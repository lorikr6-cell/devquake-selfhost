import { refundedWithoutBill, refundsOf } from './refunds-data';
import { localDayOf, type PluginDatabase } from '@devquake/plugin-sdk';
import { billTotals } from './bill';
import type { Venue } from './data';
import { billOfVenue, finalizeBill, prepaidOf } from './floor';
import {
  coversBill,
  fromStripeAmount,
  sessionExpiry,
  sessionForm,
  stripeAmount,
  type DeclinedEvent,
  type DeclineReason,
  type PaidEvent,
} from './stripe';
import { createSession } from './stripe-api';
import type { StripeMode } from './card-payments';

type Db = Omit<PluginDatabase, 'transaction'>;

// Card payments, database and network parts (ADR 0119, stages 2 and 3). The pure parts are in stripe.ts and
// stripe-sign.ts. Everything here fails closed: when anything is unclear the bill stays open and the guests
// pay at the table.

/** At most this many sessions per bill, and this many seconds between two. */
export const MAX_SESSIONS_PER_BILL = 10;
export const SESSION_GAP_SECONDS = 20;
/** A session lives about 30 minutes (`sessionExpiry`); an unpaid one younger than this is reused. */
const REUSE_MINUTES = 25;
export const EVENT_KEEP_DAYS = 90;

export type StartResult =
  | { ok: true; url: string }
  | {
      ok: false;
      error: 'cardPayOff' | 'cardPayNotNow' | 'cardPayWait' | 'cardPayFailed' | 'billClosed';
    };

interface SessionRow {
  session_id: string;
  url: string;
  amount_minor: number;
  age_seconds: number;
}

async function sessionsOf(db: Db, billId: number): Promise<SessionRow[]> {
  return db.query<SessionRow>(
    `SELECT session_id, url, amount_minor, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
       FROM bill_pay_sessions WHERE bill_id = ? ORDER BY id DESC LIMIT ?`,
    [billId, MAX_SESSIONS_PER_BILL + 1],
  );
}

/** Whether guests may be offered "Pay by card" for this bill now (the venue switched it on, keys saved, amount payable). */
export async function cardPayAvailable(
  db: Db,
  venue: Venue,
  totalMinor: number,
  hasKey: boolean,
): Promise<boolean> {
  if (!hasKey) return false;
  try {
    const [r] = await db.query<{
      enabled: number;
      api_key_enc: string | null;
      webhook_enc: string | null;
    }>('SELECT enabled, api_key_enc, webhook_enc FROM venue_payment_accounts WHERE venue_id = ?', [
      venue.id,
    ]);
    if (!r || Number(r.enabled) !== 1 || !r.api_key_enc || !r.webhook_enc) return false;
  } catch {
    return false;
  }
  return stripeAmount(totalMinor, venue.currency, venue.decimals) !== null && totalMinor > 0;
}

/**
 * Makes (or reuses) the Checkout Session for an open bill and returns Stripe's page. The amount is always
 * worked out here from the bill; the browser sends nothing but the bill's code.
 */
export async function startCheckout(
  db: Db,
  venue: Venue,
  billId: number,
  keys: { apiKey: string; mode: StripeMode },
  baseUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<StartResult> {
  const bill = await billOfVenue(db as PluginDatabase, venue.id, billId);
  if (!bill || bill.status !== 'open') return { ok: false, error: 'billClosed' };
  const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
  const amount = stripeAmount(total, venue.currency, venue.decimals);
  if (amount === null || total <= 0) return { ok: false, error: 'cardPayNotNow' };
  // Some guests already paid their share: the rest is asked as a share (part-pay-data.ts), never the whole bill.
  if ((await prepaidOf(db, billId)) > 0) return { ok: false, error: 'cardPayNotNow' };
  // Stripe's smallest charge: below it the guests pay at the table.
  if (venue.currency.toUpperCase() === 'HUF' ? amount < 17500 : amount < 50)
    return { ok: false, error: 'cardPayNotNow' };

  const past = await sessionsOf(db, billId);
  const last = past[0];
  if (last && Number(last.amount_minor) === total && last.age_seconds < REUSE_MINUTES * 60)
    return { ok: true, url: last.url };
  if (last && last.age_seconds < SESSION_GAP_SECONDS) return { ok: false, error: 'cardPayWait' };
  if (past.length >= MAX_SESSIONS_PER_BILL) return { ok: false, error: 'cardPayNotNow' };

  const code = bill.code;
  const form = sessionForm({
    billId,
    venueId: venue.id,
    venueName: venue.name,
    tableName: bill.tableName,
    amount,
    currency: venue.currency,
    successUrl: `${baseUrl}/b/${code}?paid=1`,
    cancelUrl: `${baseUrl}/b/${code}`,
    expiresAt: sessionExpiry(),
  });
  const created = await createSession(
    keys.apiKey,
    `venue-${venue.id}-bill-${billId}-${total}-${past.length}`,
    form,
    fetcher,
  );
  if (!created) return { ok: false, error: 'cardPayFailed' };
  await db.execute(
    'INSERT INTO bill_pay_sessions (bill_id, venue_id, session_id, url, amount_minor, created_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())',
    [billId, venue.id, created.id, created.url, total],
  );
  // An older unpaid session of this bill must not stay payable: best effort, never blocks the guest.
  if (last) {
    void fetcher(`https://api.stripe.com/v1/checkout/sessions/${last.session_id}/expire`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${keys.apiKey}` },
      signal: AbortSignal.timeout(10_000),
    }).catch(() => undefined);
  }
  return { ok: true, url: created.url };
}

/**
 * Money arrived online that the bill could not take: flags the bill for the staff and keeps the amount and
 * Stripe's session number of that payment (migration 0040), so it can be found in the dashboard and refunded.
 */
export async function flagBill(
  db: Db,
  venue: Venue,
  billId: number,
  reason: 'amountDiffers' | 'billClosed',
  event: Pick<PaidEvent, 'sessionId' | 'amountTotal'>,
) {
  await db.execute('UPDATE bills SET online_flag = ? WHERE id = ? AND venue_id = ?', [
    reason,
    billId,
    venue.id,
  ]);
  await db
    .execute(
      `INSERT IGNORE INTO payment_flags (bill_id, venue_id, session_id, amount_minor, reason, created_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
      [
        billId,
        venue.id,
        event.sessionId,
        fromStripeAmount(event.amountTotal, venue.currency, venue.decimals),
        reason,
      ],
    )
    .catch(() => undefined);
}

export type EventOutcome =
  'paid' | 'duplicate' | 'flagged' | 'unknown' | 'tip' | 'part' | 'takeaway';

/**
 * Applies a verified, paid Checkout Session. The bill is closed as paid by card only when the session is one
 * we made for this venue's bill, the bill is still open and the amount is still exactly the bill's total;
 * otherwise the bill is flagged for the staff (they refund in the Stripe dashboard) and nothing is closed.
 */
export async function applyPaidEvent(
  db: PluginDatabase,
  venue: Venue,
  event: PaidEvent,
  day: string,
): Promise<EventOutcome> {
  // A tip left after the bill was paid is its own thing (tip-data.ts).
  if (event.payKind === 'tip')
    return (await import('./tip-data')).applyTipEvent(db, venue, event, day);
  // A takeaway order paid when ordering (takeaway-pay-data.ts): no bill yet, the order's id in its place.
  if (event.payKind === 'takeaway') {
    const outcome = await (
      await import('./takeaway-pay-data')
    ).applyTakeawayEvent(db, venue, event);
    // Its staff are told there: 'flagged' below would tell them about a table's bill.
    return outcome === 'flagged' ? 'takeaway' : outcome;
  }
  // A guest's share of an open bill (part-pay-data.ts).
  if (event.payKind === 'part')
    return (await import('./part-pay-data')).applyPartEvent(db, venue, event, day);
  const [seen] = await db.query('SELECT 1 AS x FROM payment_events WHERE event_id = ?', [
    event.eventId,
  ]);
  if (seen) return 'duplicate';
  if (event.venueId !== venue.id) return 'unknown';
  const [session] = await db.query<{ bill_id: number }>(
    'SELECT bill_id FROM bill_pay_sessions WHERE session_id = ? AND venue_id = ?',
    [event.sessionId, venue.id],
  );
  if (!session || Number(session.bill_id) !== event.billId) return 'unknown';

  const bill = await billOfVenue(db, venue.id, event.billId);
  let outcome: EventOutcome;
  if (!bill) {
    outcome = 'unknown';
  } else if (bill.status !== 'open') {
    // Paid at the table while the guest was paying on the phone: money to give back.
    await flagBill(db, venue, bill.id, 'billClosed', event);
    outcome = 'flagged';
  } else {
    const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
    // Parts paid online meanwhile mean this whole-bill payment no longer matches what is unpaid.
    if (
      !coversBill(event, total, venue.currency, venue.decimals) ||
      (await prepaidOf(db, bill.id)) > 0
    ) {
      await flagBill(db, venue, bill.id, 'amountDiffers', event);
      outcome = 'flagged';
    } else {
      const done = await finalizeBill(db, venue, bill.id, 'card', 'Card (online)', day);
      if (done === true) {
        await db.execute('UPDATE bills SET online_paid = 1 WHERE id = ? AND venue_id = ?', [
          bill.id,
          venue.id,
        ]);
        outcome = 'paid';
        // A guest's share was recorded in the instant between our check and the closing: the bill took it as
        // part of this payment, so the guests paid too much. Flag it for a refund.
        const [late] = await db
          .query<{ prepaid_minor: number | string }>(
            'SELECT prepaid_minor FROM bills WHERE id = ? AND venue_id = ?',
            [bill.id, venue.id],
          )
          .catch(() => []);
        if (Number(late?.prepaid_minor ?? 0) > 0) {
          await flagBill(db, venue, bill.id, 'amountDiffers', event);
          outcome = 'flagged';
        }
      } else {
        // Closed by someone between our look and the payment.
        await flagBill(db, venue, bill.id, 'billClosed', event);
        outcome = 'flagged';
      }
    }
  }
  await db.execute(
    'INSERT IGNORE INTO payment_events (event_id, venue_id, created_at) VALUES (?, ?, UTC_TIMESTAMP())',
    [event.eventId, venue.id],
  );
  return outcome;
}

/**
 * The day's online card payments (the closing report, so the owner can match them with Stripe): bills the guests
 * paid online (the whole bill, or the shares the staff closed with the rest) by the day they were finalised, and
 * tips left afterwards by the day they were paid, the day worked out in the venue's time zone.
 */
export async function onlineOfDay(
  db: Db,
  venueId: number,
  day: string,
  timeZone: string,
): Promise<{ count: number; amountMinor: number; tipsMinor: number }> {
  const out = { count: 0, amountMinor: 0, tipsMinor: 0 };
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const from = new Date(Date.UTC(y, m - 1, d) - 36 * 3600_000);
  const to = new Date(Date.UTC(y, m - 1, d + 1) + 36 * 3600_000);
  const bills = await db
    .query<{ at: string | Date; card: number | string; online: number; prepaid: number | string }>(
      `SELECT finalized_at AS at, pay_card_minor AS card, online_paid AS online, prepaid_minor AS prepaid
         FROM bills WHERE venue_id = ? AND (online_paid = 1 OR prepaid_minor > 0)
          AND finalized_at >= ? AND finalized_at < ? LIMIT 2000`,
      [venueId, from, to],
    )
    .catch(async () =>
      // Before migration 0039 (no prepaid column): only whole-bill payments.
      db
        .query<{ at: string | Date; card: number | string; online: number; prepaid: number }>(
          `SELECT finalized_at AS at, pay_card_minor AS card, online_paid AS online, 0 AS prepaid
             FROM bills WHERE venue_id = ? AND online_paid = 1 AND finalized_at >= ? AND finalized_at < ? LIMIT 2000`,
          [venueId, from, to],
        )
        .catch(() => []),
    );
  for (const r of bills) {
    if (localDayOf(new Date(r.at), timeZone) !== day) continue;
    out.count += 1;
    out.amountMinor += Number(r.online) === 1 ? Number(r.card ?? 0) : Number(r.prepaid ?? 0);
  }
  const tips = await db
    .query<{ at: string | Date; amount: number | string }>(
      `SELECT paid_at AS at, amount_minor AS amount FROM bill_tips
        WHERE venue_id = ? AND status = 'paid' AND paid_at >= ? AND paid_at < ? LIMIT 2000`,
      [venueId, from, to],
    )
    .catch(() => []);
  for (const r of tips) {
    if (localDayOf(new Date(r.at), timeZone) !== day) continue;
    out.count += 1;
    out.amountMinor += Number(r.amount ?? 0);
    out.tipsMinor += Number(r.amount ?? 0);
  }
  return out;
}

/** A decline is news for this long; afterwards the table's screen no longer pops it up. */
export const DECLINE_SHOWN_SECONDS = 15 * 60;

/** A guest trying card after card must not ring the waiter for each: at most one alert a minute per bill. */
export const DECLINE_ALERT_GAP_SECONDS = 60;

/**
 * Keeps the latest declined payment of an open bill (migration 0054): the kind of reason and the time. Answers
 * whether the staff should be told (a decline newer than the last one, and not within a minute of it).
 */
export async function recordDecline(
  db: Db,
  venueId: number,
  event: DeclinedEvent,
): Promise<boolean> {
  const at = "DATE_ADD('1970-01-01 00:00:00', INTERVAL ? SECOND)";
  try {
    const [before] = await db.query<{ at: number | string | null }>(
      `SELECT TIMESTAMPDIFF(SECOND, '1970-01-01 00:00:00', online_decline_at) AS at
         FROM bills WHERE id = ? AND venue_id = ?`,
      [event.billId, venueId],
    );
    const updated = await db.execute(
      `UPDATE bills SET online_decline = ?, online_decline_at = ${at}
        WHERE id = ? AND venue_id = ? AND status = 'open'
          AND (online_decline_at IS NULL OR online_decline_at < ${at})`,
      [event.reason, event.at, event.billId, venueId, event.at],
    );
    if (updated.affectedRows !== 1) return false;
    return before?.at == null || event.at - Number(before.at) >= DECLINE_ALERT_GAP_SECONDS;
  } catch {
    return false; // migration 0054 not applied yet
  }
}

async function declineOf(
  db: Db,
  venueId: number,
  billId: number,
): Promise<{ reason: DeclineReason; at: number } | null> {
  try {
    const [r] = await db.query<{ reason: DeclineReason; at: number | string }>(
      `SELECT online_decline AS reason,
              TIMESTAMPDIFF(SECOND, '1970-01-01 00:00:00', online_decline_at) AS at
         FROM bills WHERE id = ? AND venue_id = ? AND status = 'open'
          AND online_decline_at > UTC_TIMESTAMP() - INTERVAL ${DECLINE_SHOWN_SECONDS} SECOND`,
      [billId, venueId],
    );
    return r?.reason ? { reason: r.reason, at: Number(r.at) } : null;
  } catch {
    return null;
  }
}

/** What the staff see of a bill's card payment (null before migration 0036). */
export async function onlineStateOf(
  db: Db,
  venueId: number,
  billId: number,
): Promise<{
  paid: boolean;
  flag: string | null;
  prepaid: number;
  payments: FlaggedPayment[];
  mode: 'test' | 'live';
  decline: { reason: DeclineReason; at: number } | null;
}> {
  try {
    const [r] = await db.query<{ online_paid: number; online_flag: string | null }>(
      'SELECT online_paid, online_flag FROM bills WHERE id = ? AND venue_id = ?',
      [billId, venueId],
    );
    return {
      paid: Number(r?.online_paid) === 1,
      flag: r?.online_flag ?? null,
      prepaid: await prepaidOf(db, billId),
      payments: r?.online_flag ? ((await paymentsOf(db, venueId, [billId])).get(billId) ?? []) : [],
      mode: await accountModeOf(db, venueId),
      decline: await declineOf(db, venueId, billId),
    };
  } catch {
    return { paid: false, flag: null, prepaid: 0, payments: [], mode: 'test', decline: null };
  }
}

/** Whether the venue's saved Stripe keys are for test or live mode (test when unknown). */
async function accountModeOf(db: Db, venueId: number): Promise<'test' | 'live'> {
  const [r] = await db
    .query<{ mode: string }>('SELECT mode FROM venue_payment_accounts WHERE venue_id = ?', [
      venueId,
    ])
    .catch(() => []);
  return r?.mode === 'live' ? 'live' : 'test';
}

/** A staff member has dealt with the flag (refunded in Stripe, or checked it). */
export async function clearOnlineFlag(db: Db, venueId: number, billId: number) {
  await db.execute('UPDATE bills SET online_flag = NULL WHERE id = ? AND venue_id = ?', [
    billId,
    venueId,
  ]);
  await db
    .execute('DELETE FROM payment_flags WHERE bill_id = ? AND venue_id = ?', [billId, venueId])
    .catch(() => undefined);
}

/** The scheduled run: handled event ids older than EVENT_KEEP_DAYS go. */
export async function deleteOldEvents(db: Db) {
  // Tip sessions nobody paid.
  await db
    .execute(
      "DELETE FROM bill_tips WHERE status = 'pending' AND created_at < UTC_TIMESTAMP() - INTERVAL 7 DAY LIMIT 5000",
    )
    .catch(() => undefined);
  // Shares nobody paid.
  await db
    .execute(
      "DELETE FROM bill_part_pays WHERE status = 'pending' AND created_at < UTC_TIMESTAMP() - INTERVAL 7 DAY LIMIT 5000",
    )
    .catch(() => undefined);
  try {
    await db.execute(
      'DELETE FROM payment_events WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 5000',
      [EVENT_KEEP_DAYS],
    );
  } catch {
    /* migration 0036 not applied yet */
  }
}

/** Whether this server and venue offer "Pay by card" on this open bill (the guests' page asks). */
export async function cardPayOffered(
  db: Db,
  venue: Venue,
  totalMinor: number,
  hasServerKey: boolean,
): Promise<boolean> {
  return cardPayAvailable(db, venue, totalMinor, hasServerKey);
}

export interface FlaggedPayment {
  sessionId: string;
  amountMinor: number;
}

export interface FlaggedBill {
  /** The payments to refund (empty for flags raised before migration 0040). */
  payments: FlaggedPayment[];
  id: number;
  tableName: string | null;
  at: Date;
  flag: string;
}

/** The payments to refund of these bills (migration 0040); none before it is applied. */
export async function paymentsOf(
  db: Db,
  venueId: number,
  billIds: number[],
): Promise<Map<number, FlaggedPayment[]>> {
  const out = new Map<number, FlaggedPayment[]>();
  if (!billIds.length) return out;
  const rows = await db
    .query<{ bill_id: number; session_id: string; amount_minor: number | string }>(
      `SELECT bill_id, session_id, amount_minor FROM payment_flags
        WHERE venue_id = ? AND bill_id IN (${billIds.map(() => '?').join(',')}) ORDER BY id`,
      [venueId, ...billIds],
    )
    .catch(() => []);
  for (const r of rows) {
    const list = out.get(Number(r.bill_id)) ?? [];
    list.push({ sessionId: r.session_id, amountMinor: Number(r.amount_minor) });
    out.set(Number(r.bill_id), list);
  }
  return out;
}

/** Bills with money that arrived online but could not be applied, newest first (migration 0036). */
export async function flaggedBills(db: Db, venueId: number): Promise<FlaggedBill[]> {
  try {
    const rows = await db.query<{
      id: number;
      table_name: string | null;
      at: string | Date;
      online_flag: string;
    }>(
      `SELECT id, table_name, COALESCE(finalized_at, opened_at) AS at, online_flag
         FROM bills WHERE venue_id = ? AND online_flag IS NOT NULL ORDER BY id DESC LIMIT 20`,
      [venueId],
    );
    const pays = await paymentsOf(
      db,
      venueId,
      rows.map((r) => Number(r.id)),
    );
    return rows.map((r) => ({
      id: Number(r.id),
      tableName: r.table_name,
      at: new Date(r.at),
      flag: r.online_flag,
      payments: pays.get(Number(r.id)) ?? [],
    }));
  } catch {
    return [];
  }
}

export interface CardPayState {
  /** The server can keep keys (VENUE_SECRET_KEY is set): without it the venue has no such settings at all. */
  available: boolean;
  /** Keys saved and the switch on. */
  on: boolean;
  mode: 'test' | 'live';
  /** Online card payments that closed bills in the last 24 hours. */
  last24h: { count: number; amountMinor: number };
  /** Money that arrived online but could not be applied to a bill (the same list as in Settings). */
  flagged: {
    id: number;
    tableName: string | null;
    at: string;
    flag: string;
    payments: FlaggedPayment[];
  }[];
}

/** What the owner's apps show about card payments (read only: they are set up on the website). */
export async function cardPayStateOf(
  db: Db,
  venueId: number,
  hasServerKey: boolean,
): Promise<CardPayState> {
  const none: CardPayState = {
    available: hasServerKey,
    on: false,
    mode: 'test',
    last24h: { count: 0, amountMinor: 0 },
    flagged: [],
  };
  if (!hasServerKey) return none;
  try {
    const [account] = await db.query<{ enabled: number; mode: string }>(
      'SELECT enabled, mode FROM venue_payment_accounts WHERE venue_id = ?',
      [venueId],
    );
    const [sum] = await db.query<{ n: number; total: number | null }>(
      `SELECT COUNT(*) AS n, SUM(pay_card_minor) AS total FROM bills
        WHERE venue_id = ? AND online_paid = 1 AND finalized_at > UTC_TIMESTAMP() - INTERVAL 1 DAY`,
      [venueId],
    );
    const flagged = await flaggedBills(db, venueId);
    return {
      available: true,
      on: Number(account?.enabled) === 1,
      mode: account?.mode === 'live' ? 'live' : 'test',
      last24h: { count: Number(sum?.n ?? 0), amountMinor: Number(sum?.total ?? 0) },
      flagged: flagged.map((b) => ({ ...b, at: b.at.toISOString() })),
    };
  } catch {
    return none;
  }
}

/**
 * The online card payments that closed bills in a venue month: how many and how much (before Stripe's fees), for
 * the reports. Bills keep the exact time, the venue's day is worked out here (the database's own time zone
 * tables are not relied on). Bills are kept for six months, so older months count nothing.
 */
export interface OnlineCardMonth {
  count: number;
  amountMinor: number;
  /** Of the total: what guests paid as shares or by items on bills the staff then closed. */
  parts: { count: number; amountMinor: number };
  /** Of the total: tips left by card after paying. */
  tips: { count: number; amountMinor: number };
}

export async function onlineCardOfMonth(
  db: Db,
  venueId: number,
  month: string,
  timeZone: string,
): Promise<OnlineCardMonth> {
  try {
    const [y, m] = month.split('-').map(Number) as [number, number];
    const from = new Date(Date.UTC(y, m - 1, 1) - 36 * 3600_000);
    const to = new Date(Date.UTC(y, m, 1) + 36 * 3600_000);
    const rows = await db.query<{ at: string | Date; card: number | string }>(
      `SELECT finalized_at AS at, pay_card_minor AS card FROM bills
        WHERE venue_id = ? AND online_paid = 1 AND finalized_at >= ? AND finalized_at < ? LIMIT 5000`,
      [venueId, from, to],
    );
    let count = 0;
    let amountMinor = 0;
    for (const r of rows) {
      if (localDayOf(new Date(r.at), timeZone).slice(0, 7) !== month) continue;
      count += 1;
      amountMinor += Number(r.card ?? 0);
    }
    // Bills the guests paid in part online and the staff closed with the rest (migration 0039): the online part.
    const parts = await db
      .query<{ at: string | Date; prepaid: number | string }>(
        `SELECT finalized_at AS at, prepaid_minor AS prepaid FROM bills
          WHERE venue_id = ? AND online_paid = 0 AND prepaid_minor > 0
            AND finalized_at >= ? AND finalized_at < ? LIMIT 5000`,
        [venueId, from, to],
      )
      .catch(() => []);
    const partsOut = { count: 0, amountMinor: 0 };
    const tipsOut = { count: 0, amountMinor: 0 };
    for (const r of parts) {
      if (localDayOf(new Date(r.at), timeZone).slice(0, 7) !== month) continue;
      count += 1;
      amountMinor += Number(r.prepaid ?? 0);
      partsOut.count += 1;
      partsOut.amountMinor += Number(r.prepaid ?? 0);
    }
    // Tips left afterwards by card count too (they are Stripe payments), by the day they were paid.
    const tips = await db
      .query<{ at: string | Date; amount: number | string }>(
        `SELECT paid_at AS at, amount_minor AS amount FROM bill_tips
          WHERE venue_id = ? AND status = 'paid' AND paid_at >= ? AND paid_at < ? LIMIT 5000`,
        [venueId, from, to],
      )
      .catch(() => []);
    for (const r of tips) {
      if (localDayOf(new Date(r.at), timeZone).slice(0, 7) !== month) continue;
      count += 1;
      amountMinor += Number(r.amount ?? 0);
      tipsOut.count += 1;
      tipsOut.amountMinor += Number(r.amount ?? 0);
    }
    return { count, amountMinor, parts: partsOut, tips: tipsOut };
  } catch {
    return {
      count: 0,
      amountMinor: 0,
      parts: { count: 0, amountMinor: 0 },
      tips: { count: 0, amountMinor: 0 },
    };
  }
}

export type OnlinePaymentKind = 'bill' | 'share' | 'items' | 'tip';

export interface OnlinePayment {
  kind: OnlinePaymentKind;
  at: Date;
  tableName: string | null;
  amountMinor: number;
  /** Stripe's Checkout session number (to find it in the dashboard); null for a whole bill, which keeps none. */
  sessionId: string | null;
  /** The money was sent back ('sent') or still has to be ('due'). */
  refund?: 'sent' | 'due';
  /** Set when only part of the payment went back. */
  refundedMinor?: number;
  /** An order cancelled before it got a bill: what it was (it has no table). */
  takeaway?: 'pickup' | 'delivery';
}

/**
 * The venue's most recent online card payments, newest first: whole bills, shares, items and tips (the bills are
 * kept for six months, so this is what the owner can match with Stripe's own list). A table that does not exist yet
 * (migration not applied) just adds nothing.
 */
export async function onlinePaymentsOf(
  db: Db,
  venueId: number,
  limit = 60,
): Promise<OnlinePayment[]> {
  // The queries below read at most 60 rows each (the most the list shows).
  type Row = {
    id?: number | string;
    at: string | Date;
    tbl: string | null;
    amount: number | string;
    session?: string;
  };
  const out: OnlinePayment[] = [];
  const whole = await db
    .query<Row>(
      `SELECT id, finalized_at AS at, table_name AS tbl, pay_card_minor AS amount FROM bills
        WHERE venue_id = ? AND online_paid = 1 AND finalized_at IS NOT NULL ORDER BY finalized_at DESC LIMIT 60`,
      [venueId],
    )
    .catch(() => [] as Row[]);
  const refunds = await refundsOf(
    db,
    venueId,
    whole.map((r) => Number(r.id)),
  );
  for (const r of whole) {
    const refund = refunds.get(Number(r.id));
    out.push({
      kind: 'bill',
      at: new Date(r.at),
      tableName: r.tbl,
      amountMinor: Number(r.amount ?? 0),
      sessionId: null,
      ...(refund ? { refund: refund.due ? ('due' as const) : ('sent' as const) } : {}),
      // The bill's card amount is what was charged when it was billed; a later refund of some dishes is part of it.
      ...(refund && refund.amountMinor > 0 && refund.amountMinor < Number(r.amount ?? 0)
        ? { refundedMinor: refund.amountMinor }
        : {}),
    });
  }
  for (const r of await refundedWithoutBill(db, venueId))
    out.push({
      kind: 'bill',
      at: r.at,
      tableName: null,
      amountMinor: r.amountMinor,
      sessionId: r.sessionId,
      refund: 'sent',
      takeaway: r.delivery ? 'delivery' : 'pickup',
    });
  const partRows = async (withItems: boolean) =>
    db.query<Row & { items?: string | null }>(
      `SELECT p.paid_at AS at, b.table_name AS tbl, p.amount_minor AS amount, p.session_id AS session${
        withItems ? ', p.items AS items' : ''
      } FROM bill_part_pays p JOIN bills b ON b.id = p.bill_id
        WHERE p.venue_id = ? AND p.status = 'paid' AND p.paid_at IS NOT NULL ORDER BY p.paid_at DESC LIMIT 60`,
      [venueId],
    );
  const parts = await partRows(true).catch(() => partRows(false).catch(() => []));
  for (const r of parts)
    out.push({
      kind: 'items' in r && r.items ? 'items' : 'share',
      at: new Date(r.at),
      tableName: r.tbl,
      amountMinor: Number(r.amount ?? 0),
      sessionId: r.session ?? null,
    });
  const tips = await db
    .query<Row>(
      `SELECT t.paid_at AS at, b.table_name AS tbl, t.amount_minor AS amount, t.session_id AS session
         FROM bill_tips t JOIN bills b ON b.id = t.bill_id
        WHERE t.venue_id = ? AND t.status = 'paid' AND t.paid_at IS NOT NULL ORDER BY t.paid_at DESC LIMIT 60`,
      [venueId],
    )
    .catch(() => [] as Row[]);
  for (const r of tips)
    out.push({
      kind: 'tip',
      at: new Date(r.at),
      tableName: r.tbl,
      amountMinor: Number(r.amount ?? 0),
      sessionId: r.session ?? null,
    });
  return out.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
