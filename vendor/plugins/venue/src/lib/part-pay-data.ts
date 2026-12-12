import type { PluginDatabase } from '@devquake/plugin-sdk';
import { billTotals } from './bill';
import type { Venue } from './data';
import { billOfVenue, closePrepaid, prepaidOf, recordPartPaid } from './floor';
import type { StripeMode } from './card-payments';
import { MAX_PART_SESSIONS, checkPartAmount, remainingMinor } from './part-pay';
import { minTip } from './tip-later';
import { coversBill, readCreated, sessionForm, stripeAmount, type PaidEvent } from './stripe';
import { SESSION_MINUTES } from './stripe-data';

type Db = Omit<PluginDatabase, 'transaction'>;

// A guest pays only their share of an open bill by card (migration 0039, ADR 0119). The amount is asked by the
// guest but checked here against what is unpaid; the part counts ONLY when Stripe's signed webhook confirms it,
// and the bill closes by itself when the paid parts reach its total. Everything fails closed.

/** One part session per bill every this many seconds (several guests pay together, so shorter than a whole bill's). */
export const PART_GAP_SECONDS = 5;
const REUSE_MINUTES = 25;
/** Sessions older than this no longer count toward the per-bill cap. */
const CAP_WINDOW_HOURS = 3;

export type PartStartResult =
  | { ok: true; url: string }
  | {
      ok: false;
      error: 'cardPayNotNow' | 'cardPayWait' | 'cardPayFailed' | 'billClosed' | 'partBad';
    };

/** Makes (or reuses) a Checkout Session for one guest's share of an open bill. */
export async function startPartCheckout(
  db: Db,
  venue: Venue,
  billId: number,
  rawAmount: unknown,
  keys: { apiKey: string; mode: StripeMode },
  baseUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<PartStartResult> {
  const bill = await billOfVenue(db as PluginDatabase, venue.id, billId);
  if (!bill || bill.status !== 'open') return { ok: false, error: 'billClosed' };
  const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
  const prepaid = await prepaidOf(db, bill.id);
  const amount = checkPartAmount(
    rawAmount,
    remainingMinor(total, prepaid),
    venue.currency,
    venue.decimals,
  );
  const stripe = amount === null ? null : stripeAmount(amount, venue.currency, venue.decimals);
  if (amount === null || stripe === null) return { ok: false, error: 'partBad' };

  const past = await db.query<{
    session_id: string;
    url: string;
    amount_minor: number;
    status: string;
    age_seconds: number;
  }>(
    `SELECT session_id, url, amount_minor, status, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
       FROM bill_part_pays WHERE bill_id = ? AND created_at > UTC_TIMESTAMP() - INTERVAL ? HOUR
       ORDER BY id DESC LIMIT ?`,
    [bill.id, CAP_WINDOW_HOURS, MAX_PART_SESSIONS + 1],
  );
  const same = past.find(
    (r) =>
      r.status === 'pending' &&
      Number(r.amount_minor) === amount &&
      r.age_seconds < REUSE_MINUTES * 60,
  );
  if (same) return { ok: true, url: same.url };
  if (past[0] && past[0].age_seconds < PART_GAP_SECONDS) return { ok: false, error: 'cardPayWait' };
  if (past.length >= MAX_PART_SESSIONS) return { ok: false, error: 'cardPayNotNow' };

  const form = sessionForm({
    billId: bill.id,
    venueId: venue.id,
    venueName: venue.name,
    tableName: bill.tableName,
    amount: stripe,
    currency: venue.currency,
    successUrl: `${baseUrl}/b/${bill.code}?paid=1`,
    cancelUrl: `${baseUrl}/b/${bill.code}`,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60 + 60,
    kind: 'part',
  });
  let created;
  try {
    const res = await fetcher('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keys.apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': `venue-${venue.id}-part-${bill.id}-${amount}-${past.length}`,
      },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false, error: 'cardPayFailed' };
    created = readCreated(await res.json());
  } catch {
    return { ok: false, error: 'cardPayFailed' };
  }
  if (!created) return { ok: false, error: 'cardPayFailed' };
  await db.execute(
    `INSERT INTO bill_part_pays (bill_id, venue_id, session_id, url, amount_minor, created_at)
     VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [bill.id, venue.id, created.id, created.url, amount],
  );
  return { ok: true, url: created.url };
}

/** What the guests' page needs to offer shares: what was paid online in parts and the smallest part Stripe takes. */
export async function partPayStateOf(
  db: Db,
  venue: Venue,
  billId: number,
): Promise<{ prepaid: number; minPart: number }> {
  return {
    prepaid: await prepaidOf(db, billId),
    minPart: minTip(venue.currency, venue.decimals),
  };
}

export type PartOutcome = 'part' | 'paid' | 'duplicate' | 'flagged' | 'unknown';

/**
 * A paid share (verified webhook). It counts only when the session is one we made for this venue's bill, Stripe's
 * amount is exactly what we asked, the bill is open and the parts stay within its total; then the bill closes by
 * card when they reach it. Otherwise the bill is flagged for the staff (they refund in Stripe) and nothing counts.
 */
export async function applyPartEvent(
  db: PluginDatabase,
  venue: Venue,
  event: PaidEvent,
  day: string,
): Promise<PartOutcome> {
  const [seen] = await db.query('SELECT 1 AS x FROM payment_events WHERE event_id = ?', [
    event.eventId,
  ]);
  if (seen) return 'duplicate';
  const [row] = await db.query<{ amount_minor: number; bill_id: number }>(
    'SELECT amount_minor, bill_id FROM bill_part_pays WHERE session_id = ? AND venue_id = ?',
    [event.sessionId, venue.id],
  );
  if (!row || event.venueId !== venue.id || Number(row.bill_id) !== event.billId) return 'unknown';
  const flag = (why: 'amountDiffers' | 'billClosed') =>
    db.execute('UPDATE bills SET online_flag = ? WHERE id = ? AND venue_id = ?', [
      why,
      event.billId,
      venue.id,
    ]);
  let outcome: PartOutcome;
  if (!coversBill(event, Number(row.amount_minor), venue.currency, venue.decimals)) {
    await flag('amountDiffers');
    outcome = 'flagged';
  } else {
    const recorded = await recordPartPaid(
      db,
      venue,
      event.billId,
      event.sessionId,
      Number(row.amount_minor),
    );
    if (recorded === 'billClosed') {
      await flag('billClosed');
      outcome = 'flagged';
    } else if (recorded === 'over') {
      await flag('amountDiffers');
      outcome = 'flagged';
    } else if (recorded === 'duplicate') {
      outcome = 'duplicate';
    } else {
      const closed = await closePrepaid(db, venue, event.billId, 'Card (online)', day);
      outcome = closed === 'closed' ? 'paid' : 'part';
    }
  }
  await db.execute(
    'INSERT IGNORE INTO payment_events (event_id, venue_id, created_at) VALUES (?, ?, UTC_TIMESTAMP())',
    [event.eventId, venue.id],
  );
  return outcome;
}
