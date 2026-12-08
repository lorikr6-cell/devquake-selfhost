import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  DEFAULT_LIMITS,
  KEEP_DAYS,
  isTemp,
  type CheckKind,
  type PointKind,
  type Recorded,
} from './haccp';

type Db = Omit<PluginDatabase, 'transaction'>;

// Hygiene (HACCP) logs (venue migration 0017), always for one venue.

export interface Point {
  id: number;
  kind: PointKind;
  name: string;
  min: number | null;
  max: number | null;
}

export interface Check {
  id: number;
  pointId: number | null;
  kind: CheckKind;
  name: string;
  valueTenths: number | null;
  ok: boolean;
  note: string | null;
  by: string;
  day: string;
  at: string;
}

export async function listPoints(db: Db, venueId: number): Promise<Point[]> {
  const rows = await db.query<{
    id: number;
    kind: PointKind;
    name: string;
    min_tenths: number | null;
    max_tenths: number | null;
  }>(
    `SELECT id, kind, name, min_tenths, max_tenths FROM haccp_points
      WHERE venue_id = ? AND active = 1 ORDER BY sort_order, id`,
    [venueId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    kind: r.kind,
    name: r.name,
    min: r.min_tenths === null ? null : Number(r.min_tenths),
    max: r.max_tenths === null ? null : Number(r.max_tenths),
  }));
}

export async function addPoint(
  db: Db,
  venueId: number,
  kind: PointKind,
  name: string,
  limits: { min: number; max: number } | null,
) {
  const [c] = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM haccp_points WHERE venue_id = ? AND active = 1',
    [venueId],
  );
  await db.execute(
    `INSERT INTO haccp_points (venue_id, kind, name, min_tenths, max_tenths, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      venueId,
      kind,
      name,
      isTemp(kind) ? (limits ?? DEFAULT_LIMITS[kind]).min : null,
      isTemp(kind) ? (limits ?? DEFAULT_LIMITS[kind]).max : null,
      Number(c?.n ?? 0),
    ],
  );
}

/** The usual points for a new venue (names in the owner's language); only when it has none. */
export async function addPreset(
  db: Db,
  venueId: number,
  names: { fridge: string; freezer: string; opening: string; closing: string },
): Promise<boolean> {
  if ((await listPoints(db, venueId)).length) return false;
  await addPoint(db, venueId, 'fridge', names.fridge, null);
  await addPoint(db, venueId, 'freezer', names.freezer, null);
  await addPoint(db, venueId, 'cleaning', names.opening, null);
  await addPoint(db, venueId, 'cleaning', names.closing, null);
  return true;
}

/** Removes a point; its past checks stay, with the name they were made under. */
export async function removePoint(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM haccp_points WHERE id = ? AND venue_id = ?', [
    id,
    venueId,
  ]);
  return r.affectedRows === 1;
}

export async function pointById(db: Db, venueId: number, id: number): Promise<Point | null> {
  return (await listPoints(db, venueId)).find((p) => p.id === id) ?? null;
}

export async function recordCheck(
  db: Db,
  venueId: number,
  point: Point | null,
  rec: Recorded,
  by: string,
  day: string,
) {
  await db.execute(
    `INSERT INTO haccp_checks (venue_id, point_id, kind, name, value_tenths, ok, note, by_name, day)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      venueId,
      point?.id ?? null,
      point?.kind ?? 'delivery',
      point?.name ?? rec.name ?? '',
      rec.valueTenths,
      rec.ok ? 1 : 0,
      rec.note,
      by,
      day,
    ],
  );
}

interface CheckRow {
  id: number;
  point_id: number | null;
  kind: CheckKind;
  name: string;
  value_tenths: number | null;
  ok: number;
  note: string | null;
  by_name: string;
  day: string;
  at: Date;
}

const toCheck = (r: CheckRow): Check => ({
  id: Number(r.id),
  pointId: r.point_id === null ? null : Number(r.point_id),
  kind: r.kind,
  name: r.name,
  valueTenths: r.value_tenths === null ? null : Number(r.value_tenths),
  ok: Number(r.ok) === 1,
  note: r.note,
  by: r.by_name,
  day: r.day,
  at: new Date(r.at).toISOString(),
});

const COLUMNS = `id, point_id, kind, name, value_tenths, ok, note, by_name,
  DATE_FORMAT(day, '%Y-%m-%d') AS day, at`;

export async function checksOfDay(db: Db, venueId: number, day: string): Promise<Check[]> {
  const rows = await db.query<CheckRow>(
    `SELECT ${COLUMNS} FROM haccp_checks WHERE venue_id = ? AND day = ? ORDER BY at, id`,
    [venueId, day],
  );
  return rows.map(toCheck);
}

/** The inspector's printout: every check between two days, oldest first (at most 5000). */
export async function checksBetween(
  db: Db,
  venueId: number,
  from: string,
  to: string,
): Promise<Check[]> {
  const rows = await db.query<CheckRow>(
    `SELECT ${COLUMNS} FROM haccp_checks WHERE venue_id = ? AND day BETWEEN ? AND ?
      ORDER BY day, at, id LIMIT 5000`,
    [venueId, from, to],
  );
  return rows.map(toCheck);
}

/** The scheduled run: checks older than KEEP_DAYS go. */
export async function deleteOldChecks(db: Db) {
  await db.execute('DELETE FROM haccp_checks WHERE day < CURDATE() - INTERVAL ? DAY LIMIT 5000', [
    KEEP_DAYS,
  ]);
}
