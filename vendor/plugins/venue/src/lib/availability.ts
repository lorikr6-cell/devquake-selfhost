import { SLOT_MINUTES } from './booking';
import { TABLE_HOLD_MINUTES, minutesOf, tableBusy, type ReservationStatus } from './reservations';

// Which times a guest can book online (pure, tested): inside the venue's opening hours, in the future by the
// owner's notice, and with a table of enough seats that nobody else holds around that time. A request
// holds its table too, so two guests cannot ask for the last one; a booking ends its hold when it is
// cancelled, declined, no-show or done (the party paid). No database here.

export interface DayHours {
  /** "HH:MM"; a closing time at or before the opening one means the venue stays open until midnight (bookings never run past it). */
  opens: string;
  closes: string;
}

/** A venue that has not set its hours is open from 10:00 to 23:00 every day. */
export const DEFAULT_HOURS: DayHours = { opens: '10:00', closes: '23:00' };
/** The last booking starts this long before closing. */
export const LAST_SEATING_BEFORE_CLOSE = 60;

/** Seven entries, Monday first: the day's hours, or null when the venue is closed that day. */
export type WeekHours = (DayHours | null)[];

export const defaultWeek = (): WeekHours => Array.from({ length: 7 }, () => ({ ...DEFAULT_HOURS }));

/** A week's hours from a request body: seven entries, each null (closed) or valid times; else null. */
export function weekHoursInput(raw: unknown): WeekHours | null {
  if (!Array.isArray(raw) || raw.length !== 7) return null;
  const out: WeekHours = [];
  for (const d of raw) {
    if (d === null) {
      out.push(null);
      continue;
    }
    const opens = typeof d?.opens === 'string' ? d.opens : '';
    const closes = typeof d?.closes === 'string' ? d.closes : '';
    if (minutesOf(opens) === null || minutesOf(closes) === null || opens === closes) return null;
    out.push({ opens, closes });
  }
  return out;
}

/** The first and last minute a booking may start in a day's hours; null when closed or too short. */
export function bookingWindow(hours: DayHours | null): { from: number; to: number } | null {
  if (!hours) return null;
  const opens = minutesOf(hours.opens);
  const closes = minutesOf(hours.closes);
  if (opens === null || closes === null) return null;
  const end = closes > opens ? closes : 24 * 60;
  const from = Math.ceil(opens / SLOT_MINUTES) * SLOT_MINUTES;
  const to = Math.floor((end - LAST_SEATING_BEFORE_CLOSE) / SLOT_MINUTES) * SLOT_MINUTES;
  return to >= from ? { from, to } : null;
}

export interface Seating {
  id: number;
  name: string;
  seats: number;
}

export interface HeldBooking {
  id: number;
  time: string;
  tableId: number | null;
  status: ReservationStatus;
}

export interface AvailabilityInput {
  hours: DayHours | null;
  party: number;
  tables: Seating[];
  /** The day's bookings (any status): the ones that hold a table are picked out here. */
  bookings: HeldBooking[];
  /** Tables with an open bill right now. */
  openBillTables: number[];
  /** True when the day asked for is today (the venue's day). */
  isToday: boolean;
  nowMinutes: number;
  /** Minutes from now to the start of the day asked for (0 for today); with a time it gives the notice. */
  minutesToDayStart: number;
  noticeHours: number;
}

const fmt = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** The tables that fit the party and are free at `time`, the snuggest first. */
export function freeTables(input: AvailabilityInput, time: string): Seating[] {
  const at = minutesOf(time);
  if (at === null) return [];
  return input.tables
    .filter((t) => t.seats >= input.party)
    .sort((a, b) => a.seats - b.seats || a.id - b.id)
    .filter((t) => {
      if (tableBusy(input.bookings, { id: null, time, tableId: t.id })) return false;
      // A guest still at the table, with their bill open, holds it for the next while.
      return !(
        input.isToday &&
        input.openBillTables.includes(t.id) &&
        at < input.nowMinutes + TABLE_HOLD_MINUTES
      );
    });
}

/**
 * The times offered for a party: every quarter hour of the booking window, with notice, with a free table
 * (a venue without tables offers its whole window, as it has no table to count).
 */
export function availableTimes(input: AvailabilityInput): string[] {
  const win = bookingWindow(input.hours);
  if (!win) return [];
  const out: string[] = [];
  for (let m = win.from; m <= win.to; m += SLOT_MINUTES) {
    const away = input.minutesToDayStart + (m - (input.isToday ? input.nowMinutes : 0));
    if (away < input.noticeHours * 60) continue;
    const time = fmt(m);
    if (input.tables.length === 0 || freeTables(input, time).length > 0) out.push(time);
  }
  return out;
}
