import { createHash } from 'node:crypto';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import type { Venue } from './data';
import { logoOf } from './logo-data';
import { asPaid, parseSeller, sellerJson, type Seller } from './seller';

type Db = Omit<PluginDatabase, 'transaction'>;

/** Only "the table or column is not there yet" (a migration): anything else must undo the payment. */
export function notMigrated(err: unknown): void {
  const code = (err as { code?: string }).code;
  if (code !== 'ER_NO_SUCH_TABLE' && code !== 'ER_BAD_FIELD_ERROR') throw err;
}

/** Inside the payment's transaction: the bill keeps the seller as it is now (one copy per distinct set). */
export async function keepSeller(tx: Db, venue: Venue, billId: number): Promise<void> {
  const logo = await logoOf(tx, venue.id).catch(() => null);
  const data = sellerJson(venue, logo);
  const hash = createHash('sha256').update(data).digest('hex');
  try {
    // The upsert locks the row, so the scheduled run cannot remove it before this bill points at it.
    await tx.execute(
      `INSERT INTO receipt_sellers (venue_id, hash, data, used_at) VALUES (?, ?, ?, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE used_at = UTC_TIMESTAMP()`,
      [venue.id, hash, data],
    );
    const [row] = await tx.query<{ id: number | string }>(
      'SELECT id FROM receipt_sellers WHERE venue_id = ? AND hash = ?',
      [venue.id, hash],
    );
    if (row)
      await tx.execute('UPDATE bills SET seller_id = ? WHERE id = ? AND venue_id = ?', [
        Number(row.id),
        billId,
        venue.id,
      ]);
  } catch (err) {
    notMigrated(err);
  }
}

async function sellerOfBill(db: Db, venueId: number, billId: number): Promise<Seller | null> {
  try {
    const [r] = await db.query<{ data: string }>(
      `SELECT s.data FROM bills b JOIN receipt_sellers s ON s.id = b.seller_id AND s.venue_id = b.venue_id
        WHERE b.id = ? AND b.venue_id = ?`,
      [billId, venueId],
    );
    return parseSeller(r?.data);
  } catch (err) {
    notMigrated(err);
    return null;
  }
}

/** The venue and logo a bill is shown with: as they were when it was paid, else the current ones. */
export async function venueAsPaid(
  db: Db,
  venue: Venue,
  bill: { id: number; status: 'open' | 'final' },
  logo: string | null = null,
): Promise<{ venue: Venue; logo: string | null }> {
  const kept = bill.status === 'final' ? await sellerOfBill(db, venue.id, bill.id) : null;
  return asPaid(venue, logo, kept);
}

/** The note number prefix each of these bills was paid under (bills without a kept copy are absent). */
export async function keptPrefixes(
  db: Db,
  venueId: number,
  billIds: number[],
): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  if (billIds.length === 0) return out;
  try {
    const rows = await db.query<{ id: number | string; data: string }>(
      // sql-safe: billIds.map(() => '?').join(',') — only placeholders
      `SELECT b.id, s.data FROM bills b JOIN receipt_sellers s ON s.id = b.seller_id
        WHERE b.venue_id = ? AND b.id IN (${billIds.map(() => '?').join(',')})`,
      [venueId, ...billIds],
    );
    for (const r of rows) {
      const s = parseSeller(r.data);
      if (s) out.set(Number(r.id), s.legal.prefix);
    }
  } catch (err) {
    notMigrated(err);
  }
  return out;
}

/** The scheduled run, after old bills are gone: copies no bill uses any more are removed. */
export async function deleteUnusedSellers(db: Db): Promise<void> {
  try {
    await db.execute(
      `DELETE FROM receipt_sellers WHERE used_at < UTC_TIMESTAMP() - INTERVAL 1 DAY
          AND NOT EXISTS (SELECT 1 FROM bills b WHERE b.seller_id = receipt_sellers.id) LIMIT 1000`,
    );
  } catch (err) {
    notMigrated(err);
  }
}
