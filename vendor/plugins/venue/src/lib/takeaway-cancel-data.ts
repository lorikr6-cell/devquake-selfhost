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
import { refundSession } from './stripe-api';
import { CANCEL_REASON_MAX, type KeptLine, type MoneyBack } from './takeaway';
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
      const payment = await reverseSale(tx, venue, Number(order.bill_id), day, reason, by);
      if (!online) moneyBack = payment;
      await markBillRefunded(tx, venue.id, Number(order.bill_id), online);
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
  for (const l of done.lines)
    if (l.itemId && l.itemId > 0)
      await applyRecipe(db, venue.id, l.itemId, l.qty, -1, by, `takeaway:${id}`).catch(
        () => undefined,
      );
  return { moneyBack: done.moneyBack };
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
 * What the website, the phones and the owner apps send: { reason } cancels or refunds, { retry } sends a card refund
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
  const done = await cancelTakeaway(db, venue, id, reason, by, day);
  if (!done) throw new HttpError(409, 'takeawayAnswered');
  return done.moneyBack === 'due' ? refundOrder(db, venue, id) : true;
}
