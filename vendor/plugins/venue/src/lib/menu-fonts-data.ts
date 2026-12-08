import type { PluginDatabase } from '@devquake/plugin-sdk';
import { CUSTOM_FONTS_MAX } from './menu-fonts';

type Db = Omit<PluginDatabase, 'transaction'>;

// The fonts a venue's owner uploaded for the menu (venue migration 0016): kept in the database,
// at most CUSTOM_FONTS_MAX per venue, checked by their content when they come in.

export interface OwnFont {
  id: number;
  name: string;
  mime: string;
  bytes: number;
}

export async function ownFonts(db: Db, venueId: number): Promise<OwnFont[]> {
  const rows = await db.query<{ id: number; name: string; mime: string; bytes: number }>(
    'SELECT id, name, mime, bytes FROM menu_fonts WHERE venue_id = ? ORDER BY id',
    [venueId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name,
    mime: r.mime,
    bytes: Number(r.bytes),
  }));
}

/** Adds a font; false when the venue already has the most it may have. */
export async function addOwnFont(
  db: Db,
  venueId: number,
  name: string,
  mime: string,
  data: Uint8Array,
): Promise<number | null> {
  const [c] = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM menu_fonts WHERE venue_id = ?',
    [venueId],
  );
  if (Number(c?.n ?? 0) >= CUSTOM_FONTS_MAX) return null;
  const r = await db.execute(
    'INSERT INTO menu_fonts (venue_id, name, mime, bytes, data) VALUES (?, ?, ?, ?, ?)',
    [venueId, name, mime, data.length, data],
  );
  return r.insertId;
}

export async function readOwnFont(db: Db, venueId: number, id: number) {
  const [r] = await db.query<{ mime: string; data: Uint8Array }>(
    'SELECT mime, data FROM menu_fonts WHERE id = ? AND venue_id = ?',
    [id, venueId],
  );
  return r ? { mime: r.mime, data: r.data } : null;
}

/** Removes a font; a design that used it goes back to the default font. */
export async function removeOwnFont(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM menu_fonts WHERE id = ? AND venue_id = ?', [id, venueId]);
  if (r.affectedRows === 1)
    await db.execute("UPDATE menu_designs SET font = 'serif' WHERE venue_id = ? AND font = ?", [
      venueId,
      `c${id}`,
    ]);
  return r.affectedRows === 1;
}
