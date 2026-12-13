// Cancelling an accepted or ready takeaway order, and refunding a handed-over one (0.118.0, migration 0057). The
// staff say why (the guest reads it). Money paid by card when ordering goes back through the venue's own Stripe
// account; money taken at the counter is given back by hand. A sale already recorded is taken off the day's takings.

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { keysOf } from './card-payments-data';
import type { Venue } from './data';
import { reverseSale } from './floor';
import { HttpError } from './http';
import { markBillRefunded, markRefundSent } from './refunds-data';
import { secretKeyFrom } from './secret-box';
import { applyRecipe } from './stock';
import { stripeAmount } from './stripe';
import { refundSession } from './stripe-api';
import { CANCEL_REASON_MAX, type KeptLine, type MoneyBack } from './takeaway';
import { parseRemoved, pickLines } from './takeaway-part';
import { isPaidOrder } from './takeaway-pay-data';

export const cleanReason = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, CANCEL_REASON_MAX) : '';
  return s.length >= 2 ? s : null;
};

/**
 * Cancels an accepted or ready order, or refunds a handed-over one. One transaction with the order locked, so it
 * happens once. Null when the order is not in such a state. `moneyBack` 'due': a card payment to send back.
 */
export async function cancelTakeaway(
  db: PluginDatabase,
  venue: Venue,
  id: number,
  reason: string,
  by: string,
  day: string,
): Promise<{ moneyBack: MoneyBack | null } | null> {
  const done = await db.transaction(async (tx) => {
    const [order] = await tx.query<{
      status: string;
      items: string;
      bill_id: number | null;
      made: string | null;
      cancelled_at: Date | null;
    }>(
      `SELECT status, items, bill_id, made, cancelled_at FROM takeaway_orders
        WHERE id = ? AND venue_id = ? FOR UPDATE`,
      [id, venue.id],
    );
    if (!order || order.cancelled_at || !['accepted', 'ready', 'done'].includes(order.status))
      return null;
    const online = await isPaidOrder(tx, venue.id, id);
    let moneyBack: MoneyBack | null = online ? 'due' : null;
    if (order.bill_id !== null) {
      const billId = Number(order.bill_id);
      const items = JSON.parse(order.items) as KeptLine[];
      const sale = await reverseSale(tx, venue, billId, day, reason, by, items);
      if (!online) moneyBack = sale.payment;
      await markBillRefunded(tx, venue.id, billId, online, sale.grossMinor);
    }
    await tx.execute(
      // A handed-over order that was on a bill stays "handed over": it is refunded, not undone.
      `UPDATE takeaway_orders SET status = ?, cancel_reason = ?, cancelled_by = ?, cancelled_at = UTC_TIMESTAMP(),
              money_back = ? WHERE id = ? AND venue_id = ?`,
      [order.bill_id !== null ? 'done' : 'cancelled', reason, by, moneyBack, id, venue.id],
    );
    // Nothing made yet: the ingredients go back to the stock.
    const unmade = order.status === 'accepted' && !order.made;
    return { moneyBack, lines: unmade ? (JSON.parse(order.items) as KeptLine[]) : [] };
  });
  if (!done) return null;
  await restock(db, venue.id, id, done.lines, by);
  // Refunding the whole payment covers anything still to be sent for dishes taken off before.
  await db
    .execute('UPDATE takeaway_orders SET refund_minor = 0 WHERE id = ? AND venue_id = ?', [
      id,
      venue.id,
    ])
    .catch(() => undefined);
  return { moneyBack: done.moneyBack };
}

async function restock(
  db: PluginDatabase,
  venueId: number,
  id: number,
  lines: KeptLine[],
  by: string,
) {
  for (const l of lines)
    if (l.itemId && l.itemId > 0)
      await applyRecipe(db, venueId, l.itemId, l.qty, -1, by, `takeaway:${id}`).catch(
        () => undefined,
      );
}

/**
 * Takes single dishes off an accepted, ready or handed-over order. One transaction with the order locked. 'all'
 * when nothing would be left (that is cancelling the order); null when the order is not in such a state. Money paid
 * for them goes back like a refund: by card through Stripe ('due' until sent), else by hand.
 */
export async function removeDishes(
  db: PluginDatabase,
  venue: Venue,
  id: number,
  picks: unknown,
  reason: string,
  by: string,
  day: string,
): Promise<{ due: boolean } | 'all' | null> {
  const done = await db.transaction(async (tx) => {
    const [order] = await tx.query<{
      status: string;
      items: string;
      bill_id: number | null;
      made: string | null;
      cancelled_at: Date | null;
      removed_items: string | null;
    }>(
      `SELECT status, items, bill_id, made, cancelled_at, removed_items FROM takeaway_orders
        WHERE id = ? AND venue_id = ? FOR UPDATE`,
      [id, venue.id],
    );
    if (!order || order.cancelled_at || !['accepted', 'ready', 'done'].includes(order.status))
      return null;
    const items = JSON.parse(order.items) as KeptLine[];
    const picked = pickLines(items, picks);
    if (!picked) throw new HttpError(400, 'takeawayPart');
    if (picked.all) return 'all' as const;
    const online = await isPaidOrder(tx, venue.id, id);
    if (order.bill_id !== null) {
      const billId = Number(order.bill_id);
      const sale = await reverseSale(tx, venue, billId, day, reason, by, items, picked.kept);
      await markBillRefunded(tx, venue.id, billId, online, sale.grossMinor);
    }
    const removed = [
      ...parseRemoved(order.removed_items),
      ...picked.removed.map((l) => ({
        qty: l.qty,
        name: l.name,
        priceMinor: l.priceMinor,
        reason,
      })),
    ];
    await tx.execute(
      `UPDATE takeaway_orders SET items = ?, total_minor = ?, removed_items = ?,
              money_back = IF(?, 'due', money_back), refund_minor = refund_minor + ?
        WHERE id = ? AND venue_id = ?`,
      [
        JSON.stringify(picked.kept),
        picked.kept.reduce((a, l) => a + l.priceMinor * l.qty, 0),
        JSON.stringify(removed),
        online ? 1 : 0,
        online ? picked.amountMinor : 0,
        id,
        venue.id,
      ],
    );
    const unmade = order.status === 'accepted' && !order.made;
    return { due: online, lines: unmade ? picked.removed : [] };
  });
  if (!done || done === 'all') return done;
  await restock(db, venue.id, id, done.lines, by);
  return { due: done.due };
}

/** A refused order that was already paid: its money is now to be given back. */
export async function markRefundDue(db: PluginDatabase, venueId: number, id: number) {
  await db
    .execute(
      "UPDATE takeaway_orders SET money_back = 'due' WHERE id = ? AND venue_id = ? AND money_back IS NULL",
      [id, venueId],
    )
    .catch(() => undefined);
}

async function markRefunded(db: PluginDatabase, venueId: number, id: number) {
  await db.execute(
    "UPDATE takeaway_pays SET status = 'refunded' WHERE venue_id = ? AND order_id = ? AND status = 'paid'",
    [venueId, id],
  );
  await db.execute(
    "UPDATE takeaway_orders SET money_back = 'stripe' WHERE id = ? AND venue_id = ?",
    [id, venueId],
  );
}

/** Money still to send back for dishes taken off an order that goes on (migration 0060); else null. */
async function partDue(db: PluginDatabase, venueId: number, id: number) {
  const [r] = await db
    .query<{ amount: number | string; sofar: string | null; session_id: string }>(
      `SELECT o.refund_minor AS amount, o.removed_items AS sofar, p.session_id FROM takeaway_orders o
         JOIN takeaway_pays p ON p.order_id = o.id AND p.venue_id = o.venue_id AND p.status = 'paid'
        WHERE o.id = ? AND o.venue_id = ? AND o.money_back = 'due' AND o.cancelled_at IS NULL
          AND o.status <> 'refused' AND o.refund_minor > 0`,
      [id, venueId],
    )
    .catch(() => []);
  return r ?? null;
}

async function markPartSent(db: PluginDatabase, venueId: number, id: number, amount: number) {
  await db.execute(
    `UPDATE takeaway_orders SET money_back = IF(refund_minor <= ?, NULL, 'due'),
            refund_minor = IF(refund_minor <= ?, 0, refund_minor - ?)
      WHERE id = ? AND venue_id = ?`,
    [amount, amount, amount, id, venueId],
  );
  await markRefundSent(db, venueId, id);
}

/**
 * Sends an order's card payment back through Stripe (`byHand`: the staff did it in Stripe themselves). False when
 * there is nothing to refund or Stripe refused (a key without refund rights): the order then stays "to give back".
 */
export async function refundOrder(
  db: PluginDatabase,
  venue: Venue,
  id: number,
  byHand = false,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const part = await partDue(db, venue.id, id);
  if (part) {
    const amount = Number(part.amount);
    if (!byHand) {
      const secret = secretKeyFrom();
      const keys = secret ? await keysOf(db, venue.id, secret) : null;
      const units = stripeAmount(amount, venue.currency, venue.decimals);
      // Two refunds of the same size are still two: the key also says how much was taken off so far.
      const tag = `${amount}-${parseRemoved(part.sofar).length}`;
      if (!keys || units === null) return false;
      if (!(await refundSession(keys.apiKey, part.session_id, fetcher, { units, tag })))
        return false;
    }
    await markPartSent(db, venue.id, id, amount);
    return true;
  }
  const [pay] = await db.query<{ session_id: string }>(
    `SELECT p.session_id FROM takeaway_pays p
       JOIN takeaway_orders o ON o.id = p.order_id AND o.venue_id = p.venue_id
      WHERE p.venue_id = ? AND p.order_id = ? AND p.status = 'paid' AND o.money_back = 'due'`,
    [venue.id, id],
  );
  if (!pay) return false;
  if (!byHand) {
    const secret = secretKeyFrom();
    const keys = secret ? await keysOf(db, venue.id, secret) : null;
    if (!keys || !(await refundSession(keys.apiKey, pay.session_id, fetcher))) return false;
  }
  await markRefunded(db, venue.id, id);
  await markRefundSent(db, venue.id, id);
  return true;
}

/**
 * What the website, the phones and the owner apps send: { reason } cancels or refunds, with { lines } only those
 * dishes, { retry } sends a card refund
 * that is still due, { byHand } says it was made in Stripe. `refunded` false: the card money is still to give back.
 */
export async function cancelRequest(
  db: PluginDatabase,
  venue: Venue,
  id: number,
  body: Record<string, unknown>,
  by: string,
  day: string,
): Promise<boolean> {
  if (body.retry === true || body.byHand === true)
    return refundOrder(db, venue, id, body.byHand === true);
  const reason = cleanReason(body.reason);
  if (!reason) throw new HttpError(400, 'takeawayReason');
  if (body.lines !== undefined) {
    const part = await removeDishes(db, venue, id, body.lines, reason, by, day);
    if (!part) throw new HttpError(409, 'takeawayAnswered');
    // Every dish picked: that is the whole order.
    if (part !== 'all') return part.due ? refundOrder(db, venue, id) : true;
  }
  const done = await cancelTakeaway(db, venue, id, reason, by, day);
  if (!done) throw new HttpError(409, 'takeawayAnswered');
  return done.moneyBack === 'due' ? refundOrder(db, venue, id) : true;
}
