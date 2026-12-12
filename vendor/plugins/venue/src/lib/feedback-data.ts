import type { PluginDatabase as Db } from '@devquake/plugin-sdk';
import {
  FEEDBACK_KEEP_DAYS,
  TABLE_WAIT_MINUTES,
  VENUE_PER_HOUR,
  summarize,
  type FeedbackStats,
} from './feedback';

export interface FeedbackRow {
  id: number;
  rating: number;
  comment: string | null;
  tableName: string | null;
  createdAt: Date;
}

export type AddResult = 'ok' | 'tooSoon' | 'busy';

/**
 * Saves a guest's feedback from a table. One INSERT that only happens when the table has not sent one in the last
 * `TABLE_WAIT_MINUTES` and the venue has fewer than `VENUE_PER_HOUR` in the last hour (so two taps at once store
 * one); when nothing was stored the reason is looked up. Times use UTC_TIMESTAMP() (the database's own zone may not be UTC).
 */
export async function addFeedback(
  db: Db,
  venueId: number,
  table: { id: number; name: string },
  rating: number,
  comment: string | null,
): Promise<AddResult> {
  const r = await db.execute(
    `INSERT INTO venue_feedback (venue_id, table_id, table_name, rating, comment, created_at)
     SELECT ?, ?, ?, ?, ?, UTC_TIMESTAMP() FROM DUAL
      WHERE NOT EXISTS (SELECT 1 FROM venue_feedback WHERE venue_id = ? AND table_id = ?
                         AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE)
        AND (SELECT COUNT(*) FROM venue_feedback WHERE venue_id = ?
                AND created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR) < ?`,
    [
      venueId,
      table.id,
      table.name,
      rating,
      comment,
      venueId,
      table.id,
      TABLE_WAIT_MINUTES,
      venueId,
      VENUE_PER_HOUR,
    ],
  );
  if (r.affectedRows === 1) return 'ok';
  const [recent] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM venue_feedback WHERE venue_id = ? AND table_id = ?
        AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE`,
    [venueId, table.id, TABLE_WAIT_MINUTES],
  );
  return Number(recent?.n) > 0 ? 'tooSoon' : 'busy';
}

/** The newest feedback (at most 200), optionally only a number of stars and/or matching a search over comment and table. */
export async function feedbackList(
  db: Db,
  venueId: number,
  filter: { q?: string; rating?: number } = {},
): Promise<FeedbackRow[]> {
  const where = ['venue_id = ?'];
  const params: unknown[] = [venueId];
  if (filter.rating && filter.rating >= 1 && filter.rating <= 5) {
    where.push('rating = ?');
    params.push(filter.rating);
  }
  const q = (filter.q ?? '').trim().slice(0, 60);
  if (q) {
    where.push('(comment LIKE ? OR table_name LIKE ?)');
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like);
  }
  const rows = await db
    .query<{
      id: number;
      rating: number;
      comment: string | null;
      table_name: string | null;
      created_at: string | Date;
    }>(
      `SELECT id, rating, comment, table_name, created_at FROM venue_feedback
        WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT 200`,
      params,
    )
    .catch(() => []);
  return rows.map((r) => ({
    id: Number(r.id),
    rating: Number(r.rating),
    comment: r.comment,
    tableName: r.table_name,
    createdAt: new Date(r.created_at),
  }));
}

/** The star counts and average of all the feedback kept, and how many arrived in the last 7 days (zeros before migration 0042). */
export async function feedbackStats(
  db: Db,
  venueId: number,
): Promise<FeedbackStats & { lastWeek: number }> {
  try {
    const rows = await db.query<{ rating: number; n: number }>(
      'SELECT rating, COUNT(*) AS n FROM venue_feedback WHERE venue_id = ? GROUP BY rating',
      [venueId],
    );
    const ratings: number[] = [];
    for (const r of rows) for (let i = 0; i < Number(r.n); i += 1) ratings.push(Number(r.rating));
    const [week] = await db.query<{ n: number }>(
      `SELECT COUNT(*) AS n FROM venue_feedback WHERE venue_id = ?
          AND created_at > UTC_TIMESTAMP() - INTERVAL 7 DAY`,
      [venueId],
    );
    return { ...summarize(ratings), lastWeek: Number(week?.n ?? 0) };
  } catch {
    return { ...summarize([]), lastWeek: 0 };
  }
}

export async function deleteOldFeedback(db: Db) {
  await db
    .execute(
      'DELETE FROM venue_feedback WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 5000',
      [FEEDBACK_KEEP_DAYS],
    )
    .catch(() => undefined);
}
