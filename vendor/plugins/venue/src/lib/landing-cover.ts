import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/** The cover picture's version (when it was set, in seconds) or 0 without one; 0 before migration 0044. */
export async function coverVersion(db: Db, venueId: number): Promise<number> {
  try {
    const [r] = await db.query<{ v: number | null }>(
      `SELECT IF(cover IS NULL, 0, UNIX_TIMESTAMP(cover_at)) AS v FROM venue_landing WHERE venue_id = ?`,
      [venueId],
    );
    return Number(r?.v ?? 0) || 0;
  } catch {
    return 0;
  }
}

/** The cover picture's data address, read only where it is shown (not part of the page's settings). */
export async function coverOf(db: Db, venueId: number): Promise<string | null> {
  try {
    const [r] = await db.query<{ cover: string | null }>(
      'SELECT cover FROM venue_landing WHERE venue_id = ?',
      [venueId],
    );
    return r?.cover ?? null;
  } catch {
    return null;
  }
}

export async function setCover(db: Db, venueId: number, cover: string | null) {
  await db.execute(
    `INSERT INTO venue_landing (venue_id, cover, cover_at, updated_at)
     VALUES (?, ?, IF(? IS NULL, NULL, UTC_TIMESTAMP()), UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE cover = VALUES(cover), cover_at = VALUES(cover_at), updated_at = UTC_TIMESTAMP()`,
    [venueId, cover, cover],
  );
}
