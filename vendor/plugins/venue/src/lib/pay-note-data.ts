// The note of a bill paid "another way" (migration 0056; without it there simply are none).
import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

export async function savePayNote(db: Db, venueId: number, billId: number, note: string) {
  await db
    .execute('UPDATE bills SET pay_note = ? WHERE id = ? AND venue_id = ?', [note, billId, venueId])
    .catch(() => undefined);
}

/** The notes of the venue's bills that have one, by bill id (the newest 500). */
export async function payNotes(db: Db, venueId: number): Promise<Map<number, string>> {
  try {
    const rows = await db.query<{ id: number | string; pay_note: string }>(
      'SELECT id, pay_note FROM bills WHERE venue_id = ? AND pay_note IS NOT NULL ORDER BY id DESC LIMIT 500',
      [venueId],
    );
    return new Map(rows.map((r) => [Number(r.id), r.pay_note]));
  } catch {
    return new Map();
  }
}
