import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/** How long the daily numbers are kept (days). */
export const KEEP_DAYS = 400;

export interface ViewDay {
  day: string;
  views: number;
  scans: number;
}

export interface ViewTotals {
  views: number;
  scans: number;
}

/** The sum of some days' numbers (pure). */
export function sumViews(rows: readonly ViewDay[]): ViewTotals {
  return rows.reduce((t, r) => ({ views: t.views + r.views, scans: t.scans + r.scans }), {
    views: 0,
    scans: 0,
  });
}

/**
 * Counts one opening of the page today (UTC day): one guarded upsert, numbers only (no visitor is kept). `scan` = it came
 * from the printed QR code. A failure (before migration 0046) never stops the page.
 */
export async function countView(db: Db, venueId: number, scan: boolean) {
  try {
    await db.execute(
      `INSERT INTO venue_landing_views (venue_id, day, views, scans) VALUES (?, UTC_DATE(), 1, ?)
       ON DUPLICATE KEY UPDATE views = views + 1, scans = scans + VALUES(scans)`,
      [venueId, scan ? 1 : 0],
    );
  } catch {
    /* counting is optional */
  }
}

/** The last `days` days' numbers, newest first (empty before the migration). */
export async function viewsOf(db: Db, venueId: number, days: number): Promise<ViewDay[]> {
  try {
    const rows = await db.query<{ day: string | Date; views: number; scans: number }>(
      `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, views, scans FROM venue_landing_views
        WHERE venue_id = ? AND day > UTC_DATE() - INTERVAL ? DAY ORDER BY day DESC`,
      [venueId, days],
    );
    return rows.map((r) => ({
      day: String(r.day),
      views: Number(r.views),
      scans: Number(r.scans),
    }));
  } catch {
    return [];
  }
}

export async function deleteOldViews(db: Db) {
  await db
    .execute('DELETE FROM venue_landing_views WHERE day < UTC_DATE() - INTERVAL ? DAY', [KEEP_DAYS])
    .catch(() => undefined);
}
