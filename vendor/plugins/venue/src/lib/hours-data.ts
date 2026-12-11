import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  availableTimes,
  defaultWeek,
  freeTables,
  type AvailabilityInput,
  type HeldBooking,
  type Seating,
  type WeekHours,
} from './availability';
import { weekdayOf } from './dates';

type Db = Omit<PluginDatabase, 'transaction'>;

// Opening hours (migration 0022) and what is free on a day, for online booking.

/** The venue's week; days without a row stay closed only when the venue has set any hours at all. */
export async function weekHoursOf(db: Db, venueId: number): Promise<WeekHours> {
  const rows = await db.query<{ weekday: number; opens: string | null; closes: string | null }>(
    `SELECT weekday, TIME_FORMAT(opens, '%H:%i') AS opens, TIME_FORMAT(closes, '%H:%i') AS closes
       FROM opening_hours WHERE venue_id = ?`,
    [venueId],
  );
  if (rows.length === 0) return defaultWeek();
  const week: WeekHours = Array.from({ length: 7 }, () => null);
  for (const r of rows) {
    const d = Number(r.weekday);
    if (d >= 0 && d < 7 && r.opens && r.closes) week[d] = { opens: r.opens, closes: r.closes };
  }
  return week;
}

/** Replaces the week (seven rows; a closed day keeps its row with empty times). */
export async function setWeekHours(db: Db, venueId: number, week: WeekHours): Promise<void> {
  for (let d = 0; d < 7; d++) {
    const h = week[d];
    await db.execute(
      `INSERT INTO opening_hours (venue_id, weekday, opens, closes) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE opens = VALUES(opens), closes = VALUES(closes)`,
      [venueId, d, h?.opens ?? null, h?.closes ?? null],
    );
  }
}

/** What availability needs from the database for one day. */
export async function availabilityInput(
  db: Db,
  venueId: number,
  day: string,
  party: number,
  today: string,
  nowMinutes: number,
  minutesToDayStart: number,
  noticeHours: number,
): Promise<AvailabilityInput> {
  const [tables, bookings, bills, week] = await Promise.all([
    db.query<{ id: number; name: string; seats: number }>(
      'SELECT id, name, seats FROM venue_tables WHERE venue_id = ? ORDER BY sort_order, id',
      [venueId],
    ),
    db.query<{ id: number; time: string; table_id: number | null; status: HeldBooking['status'] }>(
      `SELECT id, TIME_FORMAT(at_time, '%H:%i') AS time, table_id, status FROM reservations
        WHERE venue_id = ? AND day = ? AND table_id IS NOT NULL
          AND status IN ('requested', 'booked', 'seated') LIMIT 500`,
      [venueId, day],
    ),
    day === today
      ? db.query<{ table_id: number }>(
          `SELECT DISTINCT table_id FROM bills
            WHERE venue_id = ? AND status = 'open' AND table_id IS NOT NULL`,
          [venueId],
        )
      : Promise.resolve([] as { table_id: number }[]),
    weekHoursOf(db, venueId),
  ]);
  const seating: Seating[] = tables.map((t) => ({
    id: Number(t.id),
    name: t.name,
    seats: Number(t.seats),
  }));
  return {
    hours: week[weekdayOf(day)] ?? null,
    party,
    tables: seating,
    bookings: bookings.map((b) => ({
      id: Number(b.id),
      time: b.time,
      tableId: b.table_id === null ? null : Number(b.table_id),
      status: b.status,
    })),
    openBillTables: bills.map((b) => Number(b.table_id)),
    isToday: day === today,
    nowMinutes,
    minutesToDayStart,
    noticeHours,
  };
}

/** The times a guest may pick for a day and party size. */
export async function timesFor(
  db: Db,
  venueId: number,
  day: string,
  party: number,
  today: string,
  nowMinutes: number,
  minutesToDayStart: number,
  noticeHours: number,
): Promise<string[]> {
  return availableTimes(
    await availabilityInput(
      db,
      venueId,
      day,
      party,
      today,
      nowMinutes,
      minutesToDayStart,
      noticeHours,
    ),
  );
}

export { freeTables };
