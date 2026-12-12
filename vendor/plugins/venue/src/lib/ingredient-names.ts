import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/**
 * What each menu item is made of, as names only (no amounts, no stock), from its recipe: for the venue page, so guests
 * read "Made with …" under a dish. An item with no recipe has no entry. Empty before the stock tables exist.
 */
export async function ingredientNamesOf(db: Db, venueId: number): Promise<Map<number, string[]>> {
  const out = new Map<number, string[]>();
  try {
    const rows = await db.query<{ item_id: number; name: string }>(
      `SELECT r.item_id, i.name FROM recipe_lines r
         JOIN menu_items m ON m.id = r.item_id AND m.venue_id = ?
         JOIN ingredients i ON i.id = r.ingredient_id AND i.venue_id = ?
        ORDER BY r.item_id, i.name`,
      [venueId, venueId],
    );
    for (const r of rows) {
      const id = Number(r.item_id);
      out.set(id, [...(out.get(id) ?? []), r.name]);
    }
  } catch {
    /* no recipes yet */
  }
  return out;
}
