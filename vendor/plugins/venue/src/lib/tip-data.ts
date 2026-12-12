import type { PluginDatabase } from '@devquake/plugin-sdk';
import { billTotals } from './bill';
import type { StripeMode } from './card-payments';
import type { Venue } from './data';
import { cardPayAvailable, SESSION_GAP_SECONDS, SESSION_MINUTES } from './stripe-data';
import { coversBill, readCreated, sessionForm, stripeAmount, type PaidEvent } from './stripe';
import {
  MAX_TIPS_PER_BILL,
  TIP_NOTICE_HOURS,
  TIP_NOTICE_MAX,
  tipOffer,
  withinTipWindow,
  type TipOffer,
} from './tip-later';
import type { Bill } from './floor';

type Db = Omit<PluginDatabase, 'transaction'>;

// A tip left after the bill was paid (migration 0038, Venue 0.74.0): the Checkout Session, and what the webhook
// does when it is paid. Fails closed like the bill's own payment.

/** What the paid bill's page offers: null when it should not (open bill, too late, tips off, no card payments). */
export async function tipOfferFor(
  db: Db,
  venue: Venue,
  bill: Bill,
  hasServerKey: boolean,
): Promise<(TipOffer & { thanks: boolean }) | null> {
  if (bill.status !== 'final' || !withinTipWindow(bill.finalizedAt)) return null;
  const totals = billTotals(bill.lines, venue.tips, bill.tip, bill.discount);
  const offer = tipOffer(totals.net, totals.gross, venue.tips, venue.currency, venue.decimals);
  if (!offer || !(await cardPayAvailable(db, venue, offer.min, hasServerKey))) return null;
  let thanks = false;
  try {
    const [r] = await db.query<{ n: number }>(
      "SELECT COUNT(*) AS n FROM bill_tips WHERE bill_id = ? AND status = 'paid'",
      [bill.id],
    );
    thanks = Number(r?.n) > 0;
  } catch {
    return null; // migration 0038 not applied yet: no tips
  }
  return { ...offer, thanks };
}

export type TipResult =
  | { ok: true; url: string }
  | {
      ok: false;
      error: 'cardPayOff' | 'cardPayNotNow' | 'cardPayWait' | 'cardPayFailed' | 'tipBad';
    };

/** Makes (or reuses) the Checkout Session for a tip of `amount` (venue minor units) on a paid bill. */
export async function startTipCheckout(
  db: Db,
  venue: Venue,
  bill: Bill,
  amount: number,
  keys: { apiKey: string; mode: StripeMode },
  baseUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<TipResult> {
  const stripe = stripeAmount(amount, venue.currency, venue.decimals);
  if (stripe === null) return { ok: false, error: 'tipBad' };
  const past = await db.query<{
    session_id: string;
    url: string;
    amount_minor: number;
    status: string;
    age_seconds: number;
  }>(
    `SELECT session_id, url, amount_minor, status, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
       FROM bill_tips WHERE bill_id = ? ORDER BY id DESC LIMIT ?`,
    [bill.id, MAX_TIPS_PER_BILL + 1],
  );
  const last = past[0];
  if (
    last &&
    last.status === 'pending' &&
    Number(last.amount_minor) === amount &&
    last.age_seconds < 25 * 60
  )
    return { ok: true, url: last.url };
  if (last && last.age_seconds < SESSION_GAP_SECONDS) return { ok: false, error: 'cardPayWait' };
  if (past.length >= MAX_TIPS_PER_BILL) return { ok: false, error: 'cardPayNotNow' };

  const form = sessionForm({
    billId: bill.id,
    venueId: venue.id,
    venueName: venue.name,
    tableName: null,
    amount: stripe,
    currency: venue.currency,
    successUrl: `${baseUrl}/b/${bill.code}?tip=1`,
    cancelUrl: `${baseUrl}/b/${bill.code}`,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60 + 60,
    kind: 'tip',
  });
  let created;
  try {
    const res = await fetcher('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keys.apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': `venue-${venue.id}-tip-${bill.id}-${amount}-${past.length}`,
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
    `INSERT INTO bill_tips (bill_id, venue_id, session_id, url, amount_minor, created_at)
     VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [bill.id, venue.id, created.id, created.url, amount],
  );
  return { ok: true, url: created.url };
}

/**
 * A paid tip session (verified webhook): when it is one we made for this venue's bill and the amount is exactly what
 * we asked, the tip is marked paid ONCE (guarded UPDATE) and the day's tips and card takings grow by it. Anything
 * else changes nothing. Returns whether the tip was counted.
 */
export async function applyTipEvent(
  db: PluginDatabase,
  venue: Venue,
  event: PaidEvent,
  day: string,
): Promise<'tip' | 'duplicate' | 'unknown'> {
  const [seen] = await db.query('SELECT 1 AS x FROM payment_events WHERE event_id = ?', [
    event.eventId,
  ]);
  if (seen) return 'duplicate';
  const [row] = await db.query<{ id: number; amount_minor: number; bill_id: number }>(
    'SELECT id, amount_minor, bill_id FROM bill_tips WHERE session_id = ? AND venue_id = ?',
    [event.sessionId, venue.id],
  );
  if (!row || event.venueId !== venue.id || Number(row.bill_id) !== event.billId) return 'unknown';
  const amount = Number(row.amount_minor);
  if (!coversBill(event, amount, venue.currency, venue.decimals)) return 'unknown';
  const counted = await db.transaction(async (tx) => {
    const marked = await tx.execute(
      "UPDATE bill_tips SET status = 'paid', paid_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'pending'",
      [row.id],
    );
    if (marked.affectedRows !== 1) return false;
    await tx.execute(
      `INSERT INTO sales_days (venue_id, day, bills, tip_minor, card_minor) VALUES (?, ?, 0, ?, ?)
       ON DUPLICATE KEY UPDATE tip_minor = tip_minor + VALUES(tip_minor),
         card_minor = card_minor + VALUES(card_minor)`,
      [venue.id, day, amount, amount],
    );
    return true;
  });
  await db.execute(
    'INSERT IGNORE INTO payment_events (event_id, venue_id, created_at) VALUES (?, ?, UTC_TIMESTAMP())',
    [event.eventId, venue.id],
  );
  return counted ? 'tip' : 'duplicate';
}

export interface RecentTip {
  id: number;
  tableName: string;
  amountMinor: number;
  /** When it was paid (UTC, ISO). */
  paidAt: string;
}

/**
 * The tips guests left after paying in the last few hours (newest first), for the floor's notice: the table's name
 * (kept on the bill) and the amount. No guest data. Empty before migration 0038.
 */
export async function recentTips(db: Db, venueId: number): Promise<RecentTip[]> {
  try {
    const rows = await db.query<{
      id: number;
      table_name: string | null;
      amount_minor: number;
      paid_at: Date;
    }>(
      `SELECT t.id, b.table_name, t.amount_minor, t.paid_at
         FROM bill_tips t JOIN bills b ON b.id = t.bill_id
        WHERE t.venue_id = ? AND t.status = 'paid'
          AND t.paid_at > UTC_TIMESTAMP() - INTERVAL ${TIP_NOTICE_HOURS} HOUR
        ORDER BY t.paid_at DESC, t.id DESC LIMIT ${TIP_NOTICE_MAX}`,
      [venueId],
    );
    return rows.map((r) => ({
      id: Number(r.id),
      tableName: r.table_name ?? '',
      amountMinor: Number(r.amount_minor),
      paidAt: new Date(r.paid_at).toISOString(),
    }));
  } catch {
    return [];
  }
}
