// What the staff and stock reports read. Everything is the owner's own venue's.

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { worthOf } from './reports';

type Db = Omit<PluginDatabase, 'transaction'>;

export interface PersonBills {
  name: string;
  bills: number;
  amount: number;
}

/** Bills closed by each person between two UTC instants (bills are kept six months). */
export async function billsByPerson(
  db: Db,
  venueId: number,
  from: Date,
  to: Date,
): Promise<PersonBills[]> {
  const sql = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
  const rows = await db.query<{
    name: string | null;
    bills: number | string;
    amount: number | string;
  }>(
    `SELECT finalized_by AS name, COUNT(*) AS bills, COALESCE(SUM(gross_minor + tip_minor), 0) AS amount
       FROM bills WHERE venue_id = ? AND status = 'final' AND finalized_at >= ? AND finalized_at < ?
      GROUP BY finalized_by`,
    [venueId, sql(from), sql(to)],
  );
  // Bills closed by Stripe's confirmation, not by a person, are not on the staff report.
  return rows.flatMap((r) =>
    r.name && r.name !== 'Card (online)'
      ? [{ name: r.name, bills: Number(r.bills), amount: Number(r.amount) }]
      : [],
  );
}

/** The price of one unit of each ingredient; null: the column is not there yet (migration 0058). */
export async function unitCosts(db: Db, venueId: number): Promise<Map<number, number> | null> {
  try {
    const rows = await db.query<{ id: number | string; unit_cost: number | string }>(
      'SELECT id, unit_cost FROM ingredients WHERE venue_id = ? AND unit_cost IS NOT NULL',
      [venueId],
    );
    return new Map(rows.map((r) => [Number(r.id), Number(r.unit_cost)]));
  } catch {
    return null;
  }
}

/** Sets (or clears, with null) the price of one unit. False: no such ingredient or no column yet. */
export async function saveUnitCost(db: Db, venueId: number, id: number, cost: number | null) {
  try {
    const r = await db.execute(
      'UPDATE ingredients SET unit_cost = ? WHERE id = ? AND venue_id = ?',
      [cost, id, venueId],
    );
    return r.affectedRows === 1;
  } catch {
    return false;
  }
}

export interface Purchase {
  at: string;
  name: string;
  unit: string;
  qty: number;
  /** What it cost; a delivery booked without a price is valued at today's (`estimated`). */
  amount: number | null;
  estimated: boolean;
}

/** Every delivery kept, newest first (at most 3000). */
export async function purchasesOf(db: Db, venueId: number): Promise<Purchase[]> {
  const costs = (await unitCosts(db, venueId)) ?? new Map<number, number>();
  try {
    const rows = await db.query<{
      at: Date | string;
      ingredient_id: number | null;
      name: string;
      unit: string;
      qty: number | string;
      amount_minor: number | string | null;
    }>(
      `SELECT at, ingredient_id, name, unit, qty, amount_minor FROM stock_purchases
        WHERE venue_id = ? ORDER BY at DESC, id DESC LIMIT 3000`,
      [venueId],
    );
    return rows.map((r) => {
      const stored = r.amount_minor === null ? null : Number(r.amount_minor);
      return {
        at: new Date(r.at).toISOString(),
        name: r.name,
        unit: r.unit,
        qty: Number(r.qty),
        amount: stored ?? worthOf(Number(r.qty), costs.get(Number(r.ingredient_id)) ?? null),
        estimated: stored === null,
      };
    });
  } catch {
    return [];
  }
}

/** What orders used of each ingredient between two UTC instants (the stock's history: 90 days). */
export async function usedBetween(db: Db, venueId: number, from: Date, to: Date) {
  const sql = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
  const rows = await db.query<{ id: number | string; used: number | string }>(
    `SELECT ingredient_id AS id, -SUM(change_qty) AS used FROM stock_moves
      WHERE venue_id = ? AND reason IN ('sale', 'unsale') AND at >= ? AND at < ?
      GROUP BY ingredient_id`,
    [venueId, sql(from), sql(to)],
  );
  return new Map(rows.map((r) => [Number(r.id), Math.max(0, Number(r.used))]));
}

/** The scheduled run: deliveries older than five years go. */
export async function deleteOldPurchases(db: Db) {
  await db
    .execute(
      'DELETE FROM stock_purchases WHERE at < UTC_TIMESTAMP() - INTERVAL 1830 DAY LIMIT 2000',
    )
    .catch(() => undefined);
}
