// A takeaway or delivery order for later today (0.128.0, migration 0063): the guest picks a time inside the opening
// hours. The time is the venue's wall clock, like a table booking. Without the columns nobody can ask for a time.

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { localDateTimeToUtc } from '@devquake/ui';
import type { DayHours } from './availability';
import { minutesNowIn, todayIn, weekdayOf } from './dates';
import { weekHoursOf } from './hours-data';
import { minutesOf } from './reservations';

type Db = Omit<PluginDatabase, 'transaction'>;

const STEP = 15;

const timeOf = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * The times that can be asked for today: every quarter hour from when the kitchen could have it ready (the usual
 * preparation time after now, and after opening) until closing.
 */
export function laterSlots(hours: DayHours | null, now: number, prepMinutes: number): string[] {
  if (!hours) return [];
  const opens = minutesOf(hours.opens);
  const closes = minutesOf(hours.closes);
  if (opens === null || closes === null) return [];
  const end = closes > opens ? closes : 24 * 60 - STEP;
  const from = Math.ceil((Math.max(opens, now) + prepMinutes) / STEP) * STEP;
  const out: string[] = [];
  for (let m = from; m <= end; m += STEP) out.push(timeOf(m));
  return out;
}

export async function laterOn(db: Db, venueId: number): Promise<boolean> {
  try {
    const [r] = await db.query<{ later_on: number }>(
      'SELECT later_on FROM venue_takeaway WHERE venue_id = ?',
      [venueId],
    );
    return !!r?.later_on;
  } catch {
    return false;
  }
}

/** False before the migration. */
export async function saveLater(db: Db, venueId: number, on: boolean): Promise<boolean> {
  try {
    await db.execute('UPDATE venue_takeaway SET later_on = ? WHERE venue_id = ?', [
      on ? 1 : 0,
      venueId,
    ]);
    return true;
  } catch {
    return false;
  }
}

/** The venue's own time zone when the owner has set one (with happy hours), else the guest's. */
async function zoneOf(db: Db, venueId: number, guestZone: string | undefined): Promise<string> {
  const [r] = await db
    .query<{ time_zone: string | null }>('SELECT time_zone FROM venues WHERE id = ?', [venueId])
    .catch(() => []);
  return r?.time_zone || guestZone || 'UTC';
}

/**
 * The times on offer now (empty: the venue does not take orders for later, or it is too late today), and the zone
 * they are in. `slack` accepts a time that was offered a little while ago, when the order is sent.
 */
export async function laterTimes(
  db: Db,
  venueId: number,
  guestZone: string | undefined,
  prepMinutes: number,
  slack = 0,
): Promise<{ times: string[]; zone: string }> {
  const zone = await zoneOf(db, venueId, guestZone);
  if (!(await laterOn(db, venueId))) return { times: [], zone };
  const week = await weekHoursOf(db, venueId).catch(() => null);
  const times = laterSlots(
    week?.[weekdayOf(todayIn(zone))] ?? null,
    minutesNowIn(zone),
    Math.max(0, prepMinutes - slack),
  );
  return { times, zone };
}

/** Keeps the time an order is wanted at; true when it was stored. */
export async function keepWanted(
  db: Db,
  venueId: number,
  orderId: number,
  time: string,
  zone: string,
): Promise<boolean> {
  const at = localDateTimeToUtc(`${todayIn(zone)}T${time}`, zone);
  if (!at) return false;
  try {
    await db.execute(
      'UPDATE takeaway_orders SET wanted_time = ?, wanted_at = ? WHERE id = ? AND venue_id = ?',
      [time, at.toISOString().slice(0, 19).replace('T', ' '), orderId, venueId],
    );
    return true;
  } catch {
    return false;
  }
}

/** Fills in `wanted` ("HH:MM") of the orders that asked for a time. */
export async function withWanted<T extends { id: number }>(
  db: Db,
  orders: T[],
  venueId: number,
): Promise<(T & { wanted?: string })[]> {
  if (orders.length === 0) return orders;
  try {
    const rows = await db.query<{ id: number | string; time: string }>(
      `SELECT id, wanted_time AS time FROM takeaway_orders
        WHERE venue_id = ? AND wanted_time IS NOT NULL`,
      [venueId],
    );
    const times = new Map(rows.map((r) => [Number(r.id), r.time]));
    return orders.map((o) => (times.has(o.id) ? { ...o, wanted: times.get(o.id) } : o));
  } catch {
    return orders;
  }
}
