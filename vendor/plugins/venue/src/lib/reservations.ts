// Reservations (pure, tested). A booking is for the venue's own day and time of day (wall-clock,
// like opening hours), never a UTC instant.

import { isIsoDate } from './dates';

export const RESERVATION_STATUSES = [
  'requested',
  'booked',
  'seated',
  'cancelled',
  'no_show',
  'declined',
  'done',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const PARTY_MAX = 50;
export const NAME_MAX = 80;
export const PHONE_MAX = 40;
export const NOTE_MAX_RES = 200;
/** A table is not booked twice within this many minutes of each other. */
export const TABLE_HOLD_MINUTES = 90;
/** Bookings can be made at most this many days ahead. */
export const MAX_DAYS_AHEAD = 366;
/** A reservation (a guest's name and phone) is deleted this many days after its day. */
export const RESERVATION_KEEP_DAYS = 30;

export interface ReservationInput {
  day: string;
  time: string;
  partySize: number;
  tableId: number | null;
  guestName: string;
  phone: string | null;
  note: string | null;
}

export type ReservationCheck =
  | { ok: true; value: ReservationInput }
  | { ok: false; error: 'reservationBad' | 'reservationPast' | 'reservationFar' };

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** "HH:MM" to minutes after midnight (null when it is not a time of day). */
export function minutesOf(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** The booking form's values; `today` is the venue's day, so a past day is refused. */
export function checkReservation(
  raw: Record<string, unknown>,
  today: string,
  daysBetween: (a: string, b: string) => number,
): ReservationCheck {
  const day = raw.day;
  const time = clean(raw.time);
  const partySize = typeof raw.partySize === 'number' ? raw.partySize : NaN;
  const guestName = clean(raw.guestName);
  const phone = clean(raw.phone);
  const note = clean(raw.note);
  const tableId =
    raw.tableId === null || raw.tableId === undefined || raw.tableId === ''
      ? null
      : Number(raw.tableId);
  if (
    !isIsoDate(day) ||
    minutesOf(time) === null ||
    !Number.isInteger(partySize) ||
    partySize < 1 ||
    partySize > PARTY_MAX ||
    !guestName ||
    guestName.length > NAME_MAX ||
    phone.length > PHONE_MAX ||
    (phone !== '' && !/^[0-9+()\-. /]+$/.test(phone)) ||
    note.length > NOTE_MAX_RES ||
    (tableId !== null && !(Number.isInteger(tableId) && tableId > 0))
  )
    return { ok: false, error: 'reservationBad' };
  if (day < today) return { ok: false, error: 'reservationPast' };
  if (daysBetween(today, day) > MAX_DAYS_AHEAD) return { ok: false, error: 'reservationFar' };
  return {
    ok: true,
    value: { day, time, partySize, tableId, guestName, phone: phone || null, note: note || null },
  };
}

/**
 * A change to an existing booking: a past day is allowed (a late correction), so the day is not checked against today,
 * but a day too far ahead is still refused. (Passing a far-past "today" to checkReservation refuses every day.)
 */
export function checkReservationEdit(
  raw: Record<string, unknown>,
  today: string,
  daysBetween: (a: string, b: string) => number,
): ReservationCheck {
  const asked = typeof raw.day === 'string' ? raw.day : '';
  return checkReservation(raw, asked !== '' && asked < today ? asked : today, daysBetween);
}

/** True when another active booking holds the same table close to `time` (same day). */
export function tableBusy(
  others: { id: number; time: string; tableId: number | null; status: ReservationStatus }[],
  self: { id: number | null; time: string; tableId: number | null },
): boolean {
  if (self.tableId === null) return false;
  const at = minutesOf(self.time);
  if (at === null) return false;
  return others.some((o) => {
    if (o.id === self.id || o.tableId !== self.tableId) return false;
    if (
      o.status === 'cancelled' ||
      o.status === 'no_show' ||
      o.status === 'declined' ||
      o.status === 'done'
    )
      return false;
    const t = minutesOf(o.time);
    return t !== null && Math.abs(t - at) < TABLE_HOLD_MINUTES;
  });
}
