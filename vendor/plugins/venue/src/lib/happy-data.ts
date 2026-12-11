import type { PluginDatabase } from '@devquake/plugin-sdk';
import { priceNow, type HappyRule } from './happy-hours';

type Db = Omit<PluginDatabase, 'transaction'>;

// Happy hours in the venue's database (migration 0025).

interface Row {
  name: string;
  weekdays: number;
  start: string;
  end: string;
  percent_bp: number;
  category_id: number | null;
}

/** The venue's rules, in the order the owner set them. */
export async function rulesOf(db: Db, venueId: number): Promise<HappyRule[]> {
  const rows = await db.query<Row>(
    `SELECT name, weekdays, TIME_FORMAT(start_time, '%H:%i') AS start, TIME_FORMAT(end_time, '%H:%i') AS end,
            percent_bp, category_id
       FROM happy_hours WHERE venue_id = ? ORDER BY id LIMIT 20`,
    [venueId],
  );
  return rows.map((r) => ({
    name: r.name,
    weekdays: Number(r.weekdays),
    start: r.start,
    end: r.end,
    percentBp: Number(r.percent_bp),
    categoryId: r.category_id === null ? null : Number(r.category_id),
  }));
}

/** The venue's time zone, or null while the owner has not set happy hours. */
export async function zoneOf(db: Db, venueId: number): Promise<string | null> {
  const [r] = await db.query<{ time_zone: string | null }>(
    'SELECT time_zone FROM venues WHERE id = ?',
    [venueId],
  );
  return r?.time_zone ?? null;
}

/** Rules and zone together; no rules or no zone: nothing applies. */
export async function happyOf(db: Db, venueId: number) {
  const [rules, zone] = await Promise.all([rulesOf(db, venueId), zoneOf(db, venueId)]);
  return { rules: zone ? rules : [], zone };
}

/** True when every category named by a rule belongs to this venue. */
export async function categoriesExist(db: Db, venueId: number, rules: HappyRule[]) {
  const ids = [...new Set(rules.map((r) => r.categoryId).filter((c): c is number => c !== null))];
  if (!ids.length) return true;
  const rows = await db.query<{ id: number }>(
    `SELECT id FROM menu_categories WHERE venue_id = ? AND id IN (${ids.map(() => '?').join(',')})`,
    [venueId, ...ids],
  );
  return rows.length === ids.length;
}

/** Replaces the venue's rules and sets its time zone. */
export async function saveRules(db: Db, venueId: number, rules: HappyRule[], zone: string) {
  await db.execute('UPDATE venues SET time_zone = ? WHERE id = ?', [zone, venueId]);
  await db.execute('DELETE FROM happy_hours WHERE venue_id = ?', [venueId]);
  for (const r of rules) {
    await db.execute(
      `INSERT INTO happy_hours (venue_id, name, weekdays, start_time, end_time, percent_bp, category_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [venueId, r.name, r.weekdays, r.start, r.end, r.percentBp, r.categoryId],
    );
  }
}

/** The menu's items with their price now: `priceMinor` is what is charged, `wasMinor` the list price while a rule applies. */
export async function withHappyPrices<T extends { priceMinor: number; categoryId: number }>(
  db: Db,
  venueId: number,
  items: T[],
  now: Date = new Date(),
): Promise<(T & { wasMinor: number | null; happy: string | null })[]> {
  // Never an error: without the table (migration not applied) every item keeps its list price.
  const { rules, zone } = await happyOf(db, venueId).catch(() => ({ rules: [], zone: null }));
  return items.map((i) => {
    const p = priceNow(rules, i, zone, now);
    return { ...i, priceMinor: p.priceMinor, wasMinor: p.wasMinor, happy: p.rule };
  });
}
