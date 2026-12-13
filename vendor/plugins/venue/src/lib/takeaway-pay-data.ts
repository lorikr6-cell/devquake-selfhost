import { orderNumber } from './order-number';
// Paying a takeaway or delivery order by card when ordering (0.117.0, migration 0055), through the venue's own
// Stripe account. The amount is always the stored order's total; only Stripe's signed webhook marks it paid.
// Everything fails closed: without the migration or the account nothing is offered and no order is "paid".

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { pushCall } from './calls';
import type { Venue } from './data';
import { formatMinor } from './model';
import { pushPhones } from './phones';
import {
  coversBill,
  fromStripeAmount,
  mayPayByCard,
  sessionExpiry,
  sessionForm,
  stripeAmount,
  type PaidEvent,
} from './stripe';
import { createSession } from './stripe-api';
import { cardPayAvailable } from './stripe-data';
import type { OnlinePay } from './takeaway';

type Db = Omit<PluginDatabase, 'transaction'>;

/** An unpaid session younger than this is used again (it lives about 30 minutes). */
const REUSE_MINUTES = 25;
/** At most this many payment pages for one order, and this many seconds between two. */
const MAX_SESSIONS = 5;
const GAP_SECONDS = 20;

/** The owner's choice; 'off' before the migration. */
export async function onlinePayOf(db: Db, venueId: number): Promise<OnlinePay> {
  try {
    const [r] = await db.query<{ online_pay: number }>(
      'SELECT online_pay FROM venue_takeaway WHERE venue_id = ?',
      [venueId],
    );
    return Number(r?.online_pay) === 2 ? 'required' : Number(r?.online_pay) === 1 ? 'may' : 'off';
  } catch {
    return 'off';
  }
}

/** Saved on its own, so saving the other settings works before the migration. False: the column is missing. */
export async function saveOnlinePay(db: Db, venueId: number, pay: OnlinePay): Promise<boolean> {
  try {
    await db.execute('UPDATE venue_takeaway SET online_pay = ? WHERE venue_id = ?', [
      pay === 'required' ? 2 : pay === 'may' ? 1 : 0,
      venueId,
    ]);
    return true;
  } catch {
    return false;
  }
}

/** What the order form on the venue page says: the owner's choice, only while card payments work there. */
export async function takeawayPayOffer(db: Db, venue: Venue, hasKey: boolean): Promise<OnlinePay> {
  const pay = await onlinePayOf(db, venue.id);
  if (pay === 'off') return 'off';
  return (await cardPayAvailable(db, venue, Number.MAX_SAFE_INTEGER, hasKey)) ? pay : 'off';
}

/** Whether an order of this total can be paid by card at this venue now. */
export async function takeawayCardOk(
  db: Db,
  venue: Venue,
  totalMinor: number,
  hasKey: boolean,
): Promise<boolean> {
  return (
    mayPayByCard(totalMinor, venue.currency, venue.decimals) &&
    (await cardPayAvailable(db, venue, totalMinor, hasKey))
  );
}

export interface OrderPay {
  paid: boolean;
  /** Stripe's Checkout session number of the payment. */
  sessionId: string;
  amountMinor: number;
}

/** The paid orders of a venue by order id (empty before the migration). */
export async function paidOrders(db: Db, venueId: number): Promise<Map<number, OrderPay>> {
  try {
    const rows = await db.query<{
      order_id: number | string;
      session_id: string;
      amount_minor: number | string;
    }>(
      "SELECT order_id, session_id, amount_minor FROM takeaway_pays WHERE venue_id = ? AND status = 'paid'",
      [venueId],
    );
    return new Map(
      rows.map((r) => [
        Number(r.order_id),
        { paid: true, sessionId: r.session_id, amountMinor: Number(r.amount_minor) },
      ]),
    );
  } catch {
    return new Map();
  }
}

export async function isPaidOrder(db: Db, venueId: number, orderId: number): Promise<boolean> {
  try {
    const [r] = await db.query(
      "SELECT 1 AS x FROM takeaway_pays WHERE venue_id = ? AND order_id = ? AND status = 'paid' LIMIT 1",
      [venueId, orderId],
    );
    return !!r;
  } catch {
    return false;
  }
}

interface PayableOrder {
  id: number;
  code: string;
  status: string;
  total_minor: number | string;
  bill_id?: number | null;
}

/** An order may be paid online until it is refused, handed over or on a bill. */
export const payableStatus = (status: string) =>
  ['unpaid', 'waiting', 'accepted', 'ready'].includes(status);

export type TakeawayPayStart =
  | { ok: true; url: string }
  | { ok: false; error: 'cardPayNotNow' | 'cardPayWait' | 'cardPayFailed' | 'takeawayPaid' };

/** Makes (or reuses) the Checkout Session of an order and returns Stripe's page. */
export async function startTakeawayPay(
  db: Db,
  venue: Venue,
  code: string,
  apiKey: string,
  baseUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<TakeawayPayStart> {
  const no = { ok: false, error: 'cardPayNotNow' } as const;
  const [order] = await db.query<PayableOrder>(
    'SELECT id, code, status, total_minor, bill_id FROM takeaway_orders WHERE code = ? AND venue_id = ?',
    [code, venue.id],
  );
  if (!order || !payableStatus(order.status) || order.bill_id) return no;
  if ((await onlinePayOf(db, venue.id)) === 'off') return no;
  const total = Number(order.total_minor);
  const amount = stripeAmount(total, venue.currency, venue.decimals);
  if (amount === null || !mayPayByCard(total, venue.currency, venue.decimals)) return no;
  if (await isPaidOrder(db, venue.id, Number(order.id)))
    return { ok: false, error: 'takeawayPaid' };

  const past = await db.query<{ url: string; age: number; amount: number | string }>(
    `SELECT url, amount_minor AS amount, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age FROM takeaway_pays
      WHERE venue_id = ? AND order_id = ? ORDER BY created_at DESC LIMIT ?`,
    [venue.id, order.id, MAX_SESSIONS + 1],
  );
  const last = past[0];
  if (last && Number(last.age) < REUSE_MINUTES * 60 && Number(last.amount ?? total) === total)
    return { ok: true, url: last.url };
  if (last && Number(last.age) < GAP_SECONDS) return { ok: false, error: 'cardPayWait' };
  if (past.length >= MAX_SESSIONS) return no;

  const form = sessionForm({
    kind: 'takeaway',
    billId: Number(order.id),
    venueId: venue.id,
    venueName: venue.name,
    // On Stripe's payment page and receipt, so the payment can be matched to the order.
    tableName: `#${orderNumber(order.code)}`,
    amount,
    currency: venue.currency,
    successUrl: `${baseUrl}/o/${order.code}?paid=1`,
    cancelUrl: `${baseUrl}/o/${order.code}`,
    expiresAt: sessionExpiry(),
  });
  const created = await createSession(
    apiKey,
    `venue-${venue.id}-takeaway-${order.id}-${past.length}`,
    form,
    fetcher,
  );
  if (!created) return { ok: false, error: 'cardPayFailed' };
  await db.execute(
    'INSERT INTO takeaway_pays (session_id, venue_id, order_id, url, amount_minor, created_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())',
    [created.id, venue.id, order.id, created.url, total],
  );
  return { ok: true, url: created.url };
}

/** The staff hear about an order at once, without words and without the guest's contact. */
export async function tellStaffOfOrder(
  db: PluginDatabase,
  venue: Venue,
  order: { id: number; kind: string; name: string; totalMinor: number; wanted?: string },
  paid: boolean,
) {
  await pushCall(
    db,
    venue.id,
    { tableId: 0, waiterStaffId: null },
    {
      title: `${order.kind === 'delivery' ? '🛵' : '🛍️'}${paid ? ' 💳' : ''} ${order.name}${order.wanted ? ` ⏰ ${order.wanted}` : ''}`,
      body: `${formatMinor(order.totalMinor, venue.decimals)} ${venue.currency}`,
      url: '/takeaway',
      tag: `takeaway-${order.id}`,
    },
  ).catch(() => undefined);
  await pushPhones(
    db,
    venue.id,
    { id: order.id, tableId: 0, tableName: '', waiterStaffId: null },
    'takeaway',
  ).catch(() => undefined);
}

/** Money for an order that cannot take it: kept as 'refund' and the staff told, so it is given back in Stripe. */
async function needsRefund(db: PluginDatabase, venue: Venue, event: PaidEvent) {
  await db.execute(
    "UPDATE takeaway_pays SET status = 'refund', paid_at = UTC_TIMESTAMP() WHERE session_id = ? AND status = 'pending'",
    [event.sessionId],
  );
  const paid = fromStripeAmount(event.amountTotal, venue.currency, venue.decimals);
  await pushCall(
    db,
    venue.id,
    { tableId: 0, waiterStaffId: null },
    {
      title: `💳 ⚠️ ${venue.name}`,
      body: `${formatMinor(paid, venue.decimals)} ${venue.currency}`,
      url: '/online-payments',
      tag: `takeaway-refund-${event.billId}`,
    },
  ).catch(() => undefined);
}

/**
 * A verified, paid Checkout Session of a takeaway order (`event.billId` is the order's id). The order is paid only
 * when the session is ours, the amount is exactly its total and it can still be paid; an order that was waiting for
 * the money then goes to the staff. Anything else is kept as a refund to make.
 */
export async function applyTakeawayEvent(
  db: PluginDatabase,
  venue: Venue,
  event: PaidEvent,
): Promise<'takeaway' | 'duplicate' | 'flagged' | 'unknown'> {
  if (event.venueId !== venue.id) return 'unknown';
  const [session] = await db.query<{ order_id: number | string; status: string }>(
    'SELECT order_id, status FROM takeaway_pays WHERE session_id = ? AND venue_id = ?',
    [event.sessionId, venue.id],
  );
  if (!session || Number(session.order_id) !== event.billId) return 'unknown';
  if (session.status !== 'pending') return 'duplicate';
  const [order] = await db.query<PayableOrder & { kind: string; guest_name: string }>(
    'SELECT id, code, status, total_minor, bill_id, kind, guest_name FROM takeaway_orders WHERE id = ? AND venue_id = ?',
    [event.billId, venue.id],
  );
  if (
    !order ||
    !payableStatus(order.status) ||
    order.bill_id ||
    !coversBill(event, Number(order.total_minor), venue.currency, venue.decimals) ||
    (await isPaidOrder(db, venue.id, Number(order.id)))
  ) {
    await needsRefund(db, venue, event);
    return 'flagged';
  }
  const done = await db.execute(
    "UPDATE takeaway_pays SET status = 'paid', paid_at = UTC_TIMESTAMP() WHERE session_id = ? AND status = 'pending'",
    [event.sessionId],
  );
  if (done.affectedRows !== 1) return 'duplicate';
  const released = await db.execute(
    "UPDATE takeaway_orders SET status = 'waiting' WHERE id = ? AND venue_id = ? AND status = 'unpaid'",
    [order.id, venue.id],
  );
  // A new order for the staff only when it was waiting for the money; else they have it already.
  if (released.affectedRows === 1)
    await tellStaffOfOrder(
      db,
      venue,
      {
        id: Number(order.id),
        kind: order.kind,
        name: order.guest_name,
        totalMinor: Number(order.total_minor),
      },
      true,
    );
  return 'takeaway';
}

export interface RefundDue {
  at: Date;
  amountMinor: number;
  sessionId: string;
}

/** Takeaway money to give back: what an order could not take, and orders refused after they were paid. */
export async function takeawayRefunds(db: Db, venueId: number): Promise<RefundDue[]> {
  try {
    type Due = { at: string | Date; amount_minor: number | string; session_id: string };
    // Before migration 0057 only a refused order's payment is to be given back.
    const rows = await db
      .query<Due>(
        `SELECT p.paid_at AS at, p.session_id,
                IF(o.cancelled_at IS NULL AND o.status <> 'refused' AND o.refund_minor > 0, o.refund_minor,
                   p.amount_minor) AS amount_minor
           FROM takeaway_pays p
           LEFT JOIN takeaway_orders o ON o.id = p.order_id AND o.venue_id = p.venue_id
          WHERE p.venue_id = ? AND (p.status = 'refund' OR (p.status = 'paid' AND (o.status = 'refused' OR o.money_back = 'due')))
          ORDER BY p.paid_at DESC LIMIT 60`,
        [venueId],
      )
      .catch(() =>
        db.query<Due>(
          `SELECT p.paid_at AS at, p.amount_minor, p.session_id FROM takeaway_pays p
         LEFT JOIN takeaway_orders o ON o.id = p.order_id AND o.venue_id = p.venue_id
        WHERE p.venue_id = ? AND (p.status = 'refund' OR (p.status = 'paid' AND (o.status = 'refused' OR o.money_back = 'due')))
        ORDER BY p.paid_at DESC LIMIT 60`,
          [venueId],
        ),
      )
      .catch(() =>
        db.query<Due>(
          `SELECT p.paid_at AS at, p.amount_minor, p.session_id FROM takeaway_pays p
         LEFT JOIN takeaway_orders o ON o.id = p.order_id AND o.venue_id = p.venue_id
        WHERE p.venue_id = ? AND (p.status = 'refund' OR (p.status = 'paid' AND o.status = 'refused'))
        ORDER BY p.paid_at DESC LIMIT 60`,
          [venueId],
        ),
      );
    return rows.map((r) => ({
      at: new Date(r.at),
      amountMinor: Number(r.amount_minor),
      sessionId: r.session_id,
    }));
  } catch {
    return [];
  }
}

/** The scheduled run: orders never paid go after a day; payment rows go with the old orders. */
export async function deleteOldTakeawayPays(db: Db, keepDays: number) {
  await db
    .execute(
      "DELETE FROM takeaway_orders WHERE status = 'unpaid' AND created_at < UTC_TIMESTAMP() - INTERVAL 1 DAY",
    )
    .catch(() => undefined);
  await db
    .execute('DELETE FROM takeaway_pays WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY', [
      keepDays,
    ])
    .catch(() => undefined);
}
