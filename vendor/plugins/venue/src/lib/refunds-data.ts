// What was refunded (0.121.0, migration 0059). Before the migration nothing reads as refunded and a refund is made
// as before.

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { REFUND_MARK } from './refunds';
import { notMigrated } from './seller-data';

type Db = Omit<PluginDatabase, 'transaction'>;

/** Inside the refund's transaction. `due`: the card money is still to be sent back. */
export async function markBillRefunded(
  tx: Db,
  venueId: number,
  billId: number,
  due: boolean,
  amountMinor: number,
) {
  try {
    await tx.execute(
      'UPDATE bills SET refunded_at = UTC_TIMESTAMP(), refund_due = ? WHERE id = ? AND venue_id = ?',
      [due ? 1 : 0, billId, venueId],
    );
  } catch (err) {
    notMigrated(err);
  }
  try {
    await tx.execute(
      'UPDATE bills SET refunded_minor = refunded_minor + ? WHERE id = ? AND venue_id = ?',
      [amountMinor, billId, venueId],
    );
  } catch (err) {
    notMigrated(err);
  }
}

/** The card money of an order's bill was sent back. */
export async function markRefundSent(db: Db, venueId: number, orderId: number) {
  try {
    await db.execute(
      `UPDATE bills b JOIN takeaway_orders o ON o.bill_id = b.id AND o.venue_id = b.venue_id
          SET b.refund_due = 0 WHERE o.id = ? AND o.venue_id = ?`,
      [orderId, venueId],
    );
  } catch (err) {
    notMigrated(err);
  }
}

export interface Refunded {
  at: Date;
  due: boolean;
  /** How much of it; 0: all of it (refunded before amounts were kept). */
  amountMinor: number;
}

/** Which of these bills are refunded. */
export async function refundsOf(
  db: Db,
  venueId: number,
  billIds: number[],
): Promise<Map<number, Refunded>> {
  const out = new Map<number, Refunded>();
  if (billIds.length === 0) return out;
  const marks = billIds.map(() => '?').join(', '); // sql-safe: marks — only question marks
  const args = [venueId, ...billIds];
  type Row = { id: number | string; at: string | Date; due: number; amount?: number | string };
  const rows = await db
    .query<Row>(
      `SELECT id, refunded_at AS at, refund_due AS due, refunded_minor AS amount FROM bills
        WHERE venue_id = ? AND refunded_at IS NOT NULL AND id IN (${marks})`,
      args,
    )
    // Before migration 0060 there is no amount.
    .catch(() =>
      db
        .query<Row>(
          `SELECT id, refunded_at AS at, refund_due AS due FROM bills
            WHERE venue_id = ? AND refunded_at IS NOT NULL AND id IN (${marks})`,
          args,
        )
        .catch(() => [] as Row[]),
    );
  for (const r of rows)
    out.set(Number(r.id), {
      at: new Date(r.at),
      due: Number(r.due) === 1,
      amountMinor: Number(r.amount ?? 0),
    });
  return out;
}

/** What was refunded on each day of a period (from the refunded lines, kept 400 days). */
export async function refundsByDay(
  db: Db,
  venueId: number,
  from: string,
  to: string,
): Promise<Map<string, number>> {
  const rows = await db
    .query<{ day: string; amount: number | string }>(
      `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, SUM(amount_minor) AS amount FROM bill_voids
        WHERE venue_id = ? AND day BETWEEN ? AND ? AND reason LIKE ? GROUP BY day`,
      [venueId, from, to, `${REFUND_MARK.trim()}%`],
    )
    .catch(() => []);
  return new Map(rows.map((r) => [r.day, Number(r.amount)]));
}

/** Takeaway payments sent back for an order that never got a bill (cancelled before the handover). */
export async function refundedWithoutBill(db: Db, venueId: number) {
  const rows = await db
    .query<{ at: string | Date; amount: number | string; session: string; kind: string }>(
      `SELECT p.paid_at AS at, p.amount_minor AS amount, p.session_id AS session, o.kind
         FROM takeaway_pays p JOIN takeaway_orders o ON o.id = p.order_id AND o.venue_id = p.venue_id
        WHERE p.venue_id = ? AND p.status = 'refunded' AND o.bill_id IS NULL AND p.paid_at IS NOT NULL
        ORDER BY p.paid_at DESC LIMIT 60`,
      [venueId],
    )
    .catch(() => []);
  return rows.map((r) => ({
    at: new Date(r.at),
    amountMinor: Number(r.amount ?? 0),
    sessionId: r.session,
    delivery: r.kind === 'delivery',
  }));
}
