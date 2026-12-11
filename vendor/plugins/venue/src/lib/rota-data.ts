import type { PluginDatabase } from '@devquake/plugin-sdk';
import { addDays } from './dates';
import { HttpError } from './http';
import { ROTA_KEEP_DAYS, SHIFTS_PER_WEEK, plannedTotals, type PlannedShift } from './rota';

// Planned shifts in the venue's database (migration 0020). Every function takes the venue from its
// caller and checks that what it touches belongs to it.

type Db = Omit<PluginDatabase, 'transaction'>;

interface Row {
  id: number;
  staff_id: number | null;
  name: string;
  day: string;
  start: string;
  end: string;
  note: string | null;
}

const COLUMNS = `id, staff_id, name, DATE_FORMAT(day, '%Y-%m-%d') AS day,
  TIME_FORMAT(start_time, '%H:%i') AS start, TIME_FORMAT(end_time, '%H:%i') AS end, note`;

const toShift = (r: Row): PlannedShift => ({
  id: Number(r.id),
  staffId: r.staff_id === null ? null : Number(r.staff_id),
  name: r.name,
  day: r.day,
  start: r.start,
  end: r.end,
  note: r.note,
});

/** The shifts between two days, in the order they start (at most 5000). */
export async function shiftsBetween(
  db: Db,
  venueId: number,
  from: string,
  to: string,
  staffId?: number,
): Promise<PlannedShift[]> {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM rota_shifts
      WHERE venue_id = ? AND day BETWEEN ? AND ? ${staffId === undefined ? '' : 'AND staff_id = ?'}
      ORDER BY day, start_time, id LIMIT 5000`,
    staffId === undefined ? [venueId, from, to] : [venueId, from, to, staffId],
  );
  return rows.map(toShift);
}

/** Planned minutes per person over a period, keyed like the hours report ("s:<id>" or "n:<name>"). */
export async function plannedByPerson(
  db: Db,
  venueId: number,
  from: string,
  to: string,
  staffId?: number,
): Promise<Record<string, number>> {
  const totals = plannedTotals(await shiftsBetween(db, venueId, from, to, staffId));
  return Object.fromEntries(totals.map((t) => [t.key, t.minutes]));
}

async function weekCount(db: Db, venueId: number, day: string): Promise<number> {
  // The week (Monday to Sunday) the day is in: the caller's day may be any of its days.
  const [row] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM rota_shifts
      WHERE venue_id = ? AND YEARWEEK(day, 3) = YEARWEEK(?, 3)`,
    [venueId, day],
  );
  return Number(row?.n ?? 0);
}

export async function addShift(
  db: Db,
  venueId: number,
  staffId: number,
  day: string,
  start: string,
  end: string,
  note: string | null,
) {
  const [person] = await db.query<{ id: number; name: string }>(
    'SELECT id, name FROM staff WHERE id = ? AND venue_id = ?',
    [staffId, venueId],
  );
  if (!person) throw new HttpError(404, 'notFound');
  if ((await weekCount(db, venueId, day)) >= SHIFTS_PER_WEEK)
    throw new HttpError(409, 'weekFull', { max: SHIFTS_PER_WEEK });
  await db.execute(
    `INSERT INTO rota_shifts (venue_id, staff_id, name, day, start_time, end_time, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [venueId, person.id, person.name, day, start, end, note],
  );
}

export async function updateShift(
  db: Db,
  venueId: number,
  id: number,
  day: string,
  start: string,
  end: string,
  note: string | null,
) {
  const [row] = await db.query<{ id: number }>(
    'SELECT id FROM rota_shifts WHERE id = ? AND venue_id = ?',
    [id, venueId],
  );
  if (!row) throw new HttpError(404, 'notFound');
  await db.execute(
    `UPDATE rota_shifts SET day = ?, start_time = ?, end_time = ?, note = ? WHERE id = ? AND venue_id = ?`,
    [day, start, end, note, id, venueId],
  );
}

export async function removeShift(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM rota_shifts WHERE id = ? AND venue_id = ?', [
    id,
    venueId,
  ]);
  if (r.affectedRows !== 1) throw new HttpError(404, 'notFound');
}

/**
 * Copies the week before `monday` onto the week starting on `monday`, when that week is still empty.
 * Shifts of people who have been removed are not copied. Returns how many were copied.
 */
export async function copyPreviousWeek(db: Db, venueId: number, monday: string): Promise<number> {
  const from = addDays(monday, -7);
  const sundayFrom = addDays(monday, -1);
  const sunday = addDays(monday, 6);
  if ((await shiftsBetween(db, venueId, monday, sunday)).length > 0)
    throw new HttpError(409, 'weekNotEmpty');
  const r = await db.execute(
    `INSERT INTO rota_shifts (venue_id, staff_id, name, day, start_time, end_time, note)
     SELECT venue_id, staff_id, name, DATE_ADD(day, INTERVAL 7 DAY), start_time, end_time, note
       FROM rota_shifts
      WHERE venue_id = ? AND staff_id IS NOT NULL AND day BETWEEN ? AND ?
      LIMIT 300`, // = SHIFTS_PER_WEEK (a fixed number: SQL text holds no pasted values)
    [venueId, from, sundayFrom],
  );
  if (r.affectedRows < 1) throw new HttpError(409, 'nothingToCopy');
  return r.affectedRows;
}

/** The scheduled run: shifts older than ROTA_KEEP_DAYS go. */
export async function deleteOldShifts(db: Db) {
  await db.execute('DELETE FROM rota_shifts WHERE day < CURDATE() - INTERVAL ? DAY LIMIT 5000', [
    ROTA_KEEP_DAYS,
  ]);
}
