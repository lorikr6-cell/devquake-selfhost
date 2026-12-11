import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  KEEP_DAYS,
  MAX_OPEN_MINUTES,
  monthRange,
  totalsOf,
  type ClockEntry,
  type PersonTotal,
} from './clock';
import { HttpError } from './http';
import { plannedByPerson } from './rota-data';

// Clock entries in the venue's database (migration 0019). Every function takes the venue from its
// caller and checks that what it touches belongs to it. Times are UTC.

type Db = Omit<PluginDatabase, 'transaction'>;

/** A UTC instant as the database's DATETIME text. */
const sqlUtc = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

interface Row {
  id: number;
  staff_id: number | null;
  name: string;
  day: string;
  clock_in: Date;
  clock_out: Date | null;
  auto_closed: number;
  edited_by: string | null;
  note: string | null;
}

const COLUMNS = `id, staff_id, name, DATE_FORMAT(day, '%Y-%m-%d') AS day, clock_in, clock_out,
  auto_closed, edited_by, note`;

const toEntry = (r: Row): ClockEntry => ({
  id: Number(r.id),
  staffId: r.staff_id === null ? null : Number(r.staff_id),
  name: r.name,
  day: r.day,
  clockIn: iso(r.clock_in)!,
  clockOut: iso(r.clock_out),
  autoClosed: Number(r.auto_closed) === 1,
  editedBy: r.edited_by,
  note: r.note,
});

/** The person's open entry (they are on shift), if any. */
export async function openEntryOf(db: Db, venueId: number, staffId: number) {
  const [row] = await db.query<Row>(
    `SELECT ${COLUMNS} FROM clock_entries
      WHERE venue_id = ? AND staff_id = ? AND clock_out IS NULL ORDER BY id DESC LIMIT 1`,
    [venueId, staffId],
  );
  return row ? toEntry(row) : null;
}

/** Everyone on shift now (open entries), earliest first. */
export async function onShiftNow(db: Db, venueId: number): Promise<ClockEntry[]> {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM clock_entries WHERE venue_id = ? AND clock_out IS NULL ORDER BY clock_in, id`,
    [venueId],
  );
  return rows.map(toEntry);
}

/**
 * Clocks a person in. An entry left open for more than MAX_OPEN_MINUTES (a forgotten clock-out) is
 * closed first at its own start with `auto_closed`, so it counts for nothing until a manager fixes
 * it. Only one open entry per person: the insert only happens when there is none.
 */
export async function clockIn(
  db: Db,
  venueId: number,
  staff: { id: number; name: string },
  day: string,
  now: Date,
) {
  const cutoff = new Date(now.getTime() - MAX_OPEN_MINUTES * 60_000);
  await db.execute(
    `UPDATE clock_entries SET clock_out = clock_in, auto_closed = 1
      WHERE venue_id = ? AND staff_id = ? AND clock_out IS NULL AND clock_in < ?`,
    [venueId, staff.id, sqlUtc(cutoff)],
  );
  const r = await db.execute(
    `INSERT INTO clock_entries (venue_id, staff_id, name, day, clock_in)
     SELECT ?, ?, ?, ?, ? FROM DUAL
      WHERE NOT EXISTS (SELECT 1 FROM clock_entries WHERE staff_id = ? AND clock_out IS NULL)`,
    [venueId, staff.id, staff.name, day, sqlUtc(now), staff.id],
  );
  if (r.affectedRows !== 1) throw new HttpError(409, 'alreadyClockedIn');
}

/** Clocks a person out; nothing to close is an error (a second tap changes nothing). */
export async function clockOut(db: Db, venueId: number, staffId: number, now: Date) {
  const r = await db.execute(
    `UPDATE clock_entries SET clock_out = ?
      WHERE venue_id = ? AND staff_id = ? AND clock_out IS NULL AND clock_in < ?`,
    [sqlUtc(now), venueId, staffId, sqlUtc(now)],
  );
  if (r.affectedRows < 1) throw new HttpError(409, 'notClockedIn');
}

/** A month's entries (by the day of clocking in), oldest first; one person's when `staffId` is given. */
export async function entriesBetween(
  db: Db,
  venueId: number,
  from: string,
  to: string,
  staffId?: number,
): Promise<ClockEntry[]> {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM clock_entries
      WHERE venue_id = ? AND day BETWEEN ? AND ? ${staffId === undefined ? '' : 'AND staff_id = ?'}
      ORDER BY clock_in, id LIMIT 5000`,
    staffId === undefined ? [venueId, from, to] : [venueId, from, to, staffId],
  );
  return rows.map(toEntry);
}

/** A manager adds a forgotten shift. The person must belong to the venue. */
export async function addEntry(
  db: Db,
  venueId: number,
  staffId: number,
  clockInAt: Date,
  clockOutAt: Date,
  day: string,
  note: string | null,
  by: string,
) {
  const [person] = await db.query<{ id: number; name: string }>(
    'SELECT id, name FROM staff WHERE id = ? AND venue_id = ?',
    [staffId, venueId],
  );
  if (!person) throw new HttpError(404, 'notFound');
  await db.execute(
    `INSERT INTO clock_entries (venue_id, staff_id, name, day, clock_in, clock_out, edited_by, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [venueId, person.id, person.name, day, sqlUtc(clockInAt), sqlUtc(clockOutAt), by, note],
  );
}

/** A manager corrects the times and note of an entry (clears "to fix"). */
export async function updateEntry(
  db: Db,
  venueId: number,
  id: number,
  clockInAt: Date,
  clockOutAt: Date,
  day: string,
  note: string | null,
  by: string,
) {
  const [row] = await db.query<{ id: number }>(
    'SELECT id FROM clock_entries WHERE id = ? AND venue_id = ?',
    [id, venueId],
  );
  if (!row) throw new HttpError(404, 'notFound');
  await db.execute(
    `UPDATE clock_entries SET day = ?, clock_in = ?, clock_out = ?, auto_closed = 0, edited_by = ?, note = ?
      WHERE id = ? AND venue_id = ?`,
    [day, sqlUtc(clockInAt), sqlUtc(clockOutAt), by, note, id, venueId],
  );
}

export async function removeEntry(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM clock_entries WHERE id = ? AND venue_id = ?', [
    id,
    venueId,
  ]);
  if (r.affectedRows !== 1) throw new HttpError(404, 'notFound');
}

/** The scheduled run: entries older than KEEP_DAYS go. */
export async function deleteOldEntries(db: Db) {
  await db.execute('DELETE FROM clock_entries WHERE day < CURDATE() - INTERVAL ? DAY LIMIT 5000', [
    KEEP_DAYS,
  ]);
}

export interface Hours {
  month: string;
  entries: ClockEntry[];
  totals: PersonTotal[];
  /** The staff a manager can add a shift for. */
  staff: { id: number; name: string }[];
  /** Planned minutes in the month per person, keyed like the totals (the rota). */
  planned: Record<string, number>;
}

/** A month's hours as the person may see them: a manager everyone's, anyone else only their own. */
export async function hoursOf(
  db: Db,
  venueId: number,
  month: string,
  manager: boolean,
  staffId: number | null,
): Promise<Hours> {
  const { from, to } = monthRange(month);
  const entries =
    manager || staffId === null
      ? manager
        ? await entriesBetween(db, venueId, from, to)
        : []
      : await entriesBetween(db, venueId, from, to, staffId);
  const staff = manager
    ? (
        await db.query<{ id: number; name: string }>(
          'SELECT id, name FROM staff WHERE venue_id = ? AND active = 1 ORDER BY name',
          [venueId],
        )
      ).map((r) => ({ id: Number(r.id), name: r.name }))
    : [];
  const { from: first, to: last } = monthRange(month);
  const planned = await plannedByPerson(
    db,
    venueId,
    first,
    last,
    manager ? undefined : (staffId ?? -1),
  );
  return { month, entries, totals: totalsOf(entries), staff, planned };
}
