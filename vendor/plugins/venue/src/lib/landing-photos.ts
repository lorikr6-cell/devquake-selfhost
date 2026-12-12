import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/** At most this many photos per venue, each at most this many characters as a data address, a caption this long. */
export const PHOTOS_MAX = 8;
export const PHOTO_MAX_CHARS = 200_000;
export const CAPTION_MAX = 80;

/** A caption as typed: one line, trimmed, shortened; web addresses are refused (null). */
export function checkCaption(raw: unknown): string | null {
  const s = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, CAPTION_MAX) : '';
  return /https?:|www\./i.test(s) ? null : s;
}

export interface Photo {
  id: number;
  caption: string;
}

/** The photos' ids and captions in the order they were added (never the pictures); empty before migration 0048. */
export async function photosOf(db: Db, venueId: number): Promise<Photo[]> {
  try {
    const rows = await db
      .query<{ id: number; caption: string }>(
        'SELECT id, caption FROM venue_landing_photos WHERE venue_id = ? ORDER BY sort_order, id LIMIT ?',
        [venueId, PHOTOS_MAX],
      )
      // Before migration 0050 there is no sort_order: the order they were added in.
      .catch(() =>
        db.query<{ id: number; caption: string }>(
          'SELECT id, caption FROM venue_landing_photos WHERE venue_id = ? ORDER BY id LIMIT ?',
          [venueId, PHOTOS_MAX],
        ),
      );
    return rows.map((r) => ({ id: Number(r.id), caption: r.caption }));
  } catch {
    return [];
  }
}

/** The ids with `id` moved one place earlier or later (unchanged at the ends or when it is not in the list). */
export function moved(ids: number[], id: number, dir: 'earlier' | 'later'): number[] {
  const i = ids.indexOf(id);
  const j = dir === 'earlier' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

/** Moves a photo one place; the places are written again as 1, 2, 3, … so equal or missing values cannot get stuck. */
export async function movePhoto(db: Db, venueId: number, id: number, dir: 'earlier' | 'later') {
  const ids = (await photosOf(db, venueId)).map((p) => p.id);
  const next = moved(ids, id, dir);
  for (let i = 0; i < next.length; i++)
    await db.execute(
      'UPDATE venue_landing_photos SET sort_order = ? WHERE venue_id = ? AND id = ?',
      [i + 1, venueId, next[i]],
    );
}

/** One picture's data address, read only where it is shown. */
export async function photoData(db: Db, venueId: number, id: number): Promise<string | null> {
  try {
    const [r] = await db.query<{ photo: string }>(
      'SELECT photo FROM venue_landing_photos WHERE venue_id = ? AND id = ?',
      [venueId, id],
    );
    return r?.photo ?? null;
  } catch {
    return null;
  }
}

/** Adds a photo with ONE guarded statement that inserts only while the venue has fewer than PHOTOS_MAX; null when full. */
export async function addPhoto(
  db: Db,
  venueId: number,
  photo: string,
  caption: string,
): Promise<number | null> {
  const r = await db
    .execute(
      `INSERT INTO venue_landing_photos (venue_id, photo, caption, sort_order, created_at)
       SELECT ?, ?, ?, COALESCE((SELECT MAX(p.sort_order) FROM venue_landing_photos p WHERE p.venue_id = ?), 0) + 1,
              UTC_TIMESTAMP() FROM DUAL
        WHERE (SELECT COUNT(*) FROM venue_landing_photos WHERE venue_id = ?) < ?`,
      [venueId, photo, caption, venueId, venueId, PHOTOS_MAX],
    )
    // Before migration 0050 (no sort_order): added at the end by its id.
    .catch(() =>
      db.execute(
        `INSERT INTO venue_landing_photos (venue_id, photo, caption, created_at)
         SELECT ?, ?, ?, UTC_TIMESTAMP() FROM DUAL
          WHERE (SELECT COUNT(*) FROM venue_landing_photos WHERE venue_id = ?) < ?`,
        [venueId, photo, caption, venueId, PHOTOS_MAX],
      ),
    );
  return r.affectedRows === 1 ? Number(r.insertId) : null;
}

export async function setCaption(db: Db, venueId: number, id: number, caption: string) {
  const r = await db.execute(
    'UPDATE venue_landing_photos SET caption = ? WHERE venue_id = ? AND id = ?',
    [caption, venueId, id],
  );
  return r.affectedRows === 1;
}

export async function removePhoto(db: Db, venueId: number, id: number) {
  await db.execute('DELETE FROM venue_landing_photos WHERE venue_id = ? AND id = ?', [venueId, id]);
}
