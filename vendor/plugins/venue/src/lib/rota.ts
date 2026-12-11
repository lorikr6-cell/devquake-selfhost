import { addDays, isIsoDate, mondayOf } from './dates';
import { minutesOf } from './reservations';

// The weekly rota (pure, tested): planned shifts as the venue's own wall-clock days and times (like
// reservations), their length, a week's totals per person. No database here.

/** Planned shifts are deleted this long after their day. */
export const ROTA_KEEP_DAYS = 400;
export const MAX_PLANNED_MINUTES = 16 * 60;
/** A week cannot hold more shifts than this (a cap on what a venue can store). */
export const SHIFTS_PER_WEEK = 300;

export interface PlannedShift {
  id: number;
  staffId: number | null;
  name: string;
  day: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string; // HH:MM; at or before the start means the next day
  note: string | null;
}

/** Length of a planned shift in minutes (an end before the start crosses midnight); null when a time is invalid or both are equal. */
export function shiftMinutes(start: string, end: string): number | null {
  const a = minutesOf(start);
  const b = minutesOf(end);
  if (a === null || b === null || a === b) return null;
  return b > a ? b - a : b + 24 * 60 - a;
}

export function checkShift(
  start: string,
  end: string,
): 'badTime' | 'sameTime' | 'shiftTooLong' | null {
  if (minutesOf(start) === null || minutesOf(end) === null) return 'badTime';
  const m = shiftMinutes(start, end);
  if (m === null) return 'sameTime';
  return m > MAX_PLANNED_MINUTES ? 'shiftTooLong' : null;
}

/** The Monday of the week asked for (a "YYYY-MM-DD" inside it), else of the week of `today`. */
export function weekOf(raw: unknown, today: string): string {
  return mondayOf(isIsoDate(raw) ? raw : today);
}

/** The seven days of the week starting on `monday`. */
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export interface PlannedTotal {
  key: string;
  name: string;
  minutes: number;
  shifts: number;
}

/** Planned minutes per person (by staff id; a removed person's by name), most hours first. */
export function plannedTotals(shifts: PlannedShift[]): PlannedTotal[] {
  const by = new Map<string, PlannedTotal>();
  for (const s of shifts) {
    const key = s.staffId === null ? `n:${s.name}` : `s:${s.staffId}`;
    const p = by.get(key) ?? { key, name: s.name, minutes: 0, shifts: 0 };
    p.minutes += shiftMinutes(s.start, s.end) ?? 0;
    p.shifts += 1;
    by.set(key, p);
  }
  return [...by.values()].sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name));
}

/** A shift's wall-clock label: "08:00–16:30". */
export const rangeLabel = (s: Pick<PlannedShift, 'start' | 'end'>) => `${s.start}–${s.end}`;

/** True when the shift ends on the next day. */
export const endsNextDay = (s: Pick<PlannedShift, 'start' | 'end'>) => s.end <= s.start;
