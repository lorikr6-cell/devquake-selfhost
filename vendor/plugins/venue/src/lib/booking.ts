import { isIsoDate } from './dates';
import { PARTY_MAX, NAME_MAX, PHONE_MAX, NOTE_MAX_RES, minutesOf } from './reservations';

// Online booking (pure, tested): a guest's request from the public page. The venue's own wall-clock
// day and time, like every reservation. No database here.

/** The owner's online-booking settings. */
export interface BookingSettings {
  online: boolean;
  maxParty: number;
  daysAhead: number;
  noticeHours: number;
}

export const DEFAULT_BOOKING: BookingSettings = {
  online: false,
  maxParty: 8,
  daysAhead: 60,
  noticeHours: 2,
};

export const MAX_PARTY_CHOICES = [2, 4, 6, 8, 10, 12, 16, 20] as const;
export const DAYS_AHEAD_CHOICES = [7, 14, 30, 60, 90, 180] as const;
export const NOTICE_CHOICES = [0, 1, 2, 4, 12, 24, 48] as const;

/** Requests wait this long at most before the venue answers (a cap on what one venue can hold). */
export const REQUESTS_MAX_OPEN = 40;
/** One phone number may have this many open online bookings (requested or accepted, still to come). */
export const PER_PHONE_OPEN = 2;
/** At most this many online requests per venue per hour (a flood stops here). */
export const REQUESTS_PER_HOUR = 12;
/** Times are offered every this many minutes. */
export const SLOT_MINUTES = 15;

/** The guest's key to their booking page: 16 characters, no look-alikes. */
export const BOOKING_CODE = /^[a-hjkmnp-z2-9]{16}$/;
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** A code from random bytes (caller gives 16 of them). */
export function codeFromBytes(bytes: ArrayLike<number>): string {
  let out = '';
  for (let i = 0; i < 16; i++) out += CODE_ALPHABET[(bytes[i] ?? 0) % CODE_ALPHABET.length];
  return out;
}

/** Settings from a request body, each field bounded; unknown fields keep `current`. */
export function bookingSettingsInput(
  raw: Record<string, unknown>,
  current: BookingSettings,
): BookingSettings | null {
  const next = { ...current };
  if (raw.online !== undefined) {
    if (typeof raw.online !== 'boolean') return null;
    next.online = raw.online;
  }
  const num = (key: 'maxParty' | 'daysAhead' | 'noticeHours', choices: readonly number[]) => {
    if (raw[key] === undefined) return true;
    const v = Number(raw[key]);
    if (!choices.includes(v)) return false;
    next[key] = v;
    return true;
  };
  if (
    !num('maxParty', MAX_PARTY_CHOICES) ||
    !num('daysAhead', DAYS_AHEAD_CHOICES) ||
    !num('noticeHours', NOTICE_CHOICES)
  )
    return null;
  return next;
}

export interface OnlineInput {
  day: string;
  time: string;
  partySize: number;
  guestName: string;
  phone: string;
  /** The guest's address for the venue's answer; null when this host cannot send emails. */
  email: string | null;
  note: string | null;
}

export type OnlineError =
  'bookingBad' | 'bookingPast' | 'bookingFar' | 'bookingParty' | 'bookingPhone' | 'bookingEmail';

export const EMAIL_MAX = 254;
const EMAIL = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\]{2,}$/;

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/**
 * A guest's request. `today` and `nowMinutes` are the venue's day and minutes since midnight now
 * (the venue's time zone); `daysBetween` as in dates.ts. A filled `website` field (hidden from people)
 * marks a bot. The phone is required: the venue may call to confirm.
 */
export function checkOnline(
  raw: Record<string, unknown>,
  settings: BookingSettings,
  today: string,
  nowMinutes: number,
  daysBetween: (a: string, b: string) => number,
  /** True when the host can email the guest's address: it is then required. */
  needEmail = false,
): { ok: true; value: OnlineInput } | { ok: false; error: OnlineError } {
  const day = raw.day;
  const time = clean(raw.time);
  const at = minutesOf(time);
  const partySize = typeof raw.partySize === 'number' ? raw.partySize : NaN;
  const guestName = clean(raw.guestName);
  const phone = clean(raw.phone);
  const note = clean(raw.note);
  const email = clean(raw.email).toLowerCase();
  if (
    clean(raw.website) !== '' ||
    !isIsoDate(day) ||
    at === null ||
    at % SLOT_MINUTES !== 0 ||
    !Number.isInteger(partySize) ||
    partySize < 1 ||
    guestName === '' ||
    guestName.length > NAME_MAX ||
    note.length > NOTE_MAX_RES
  )
    return { ok: false, error: 'bookingBad' };
  if (phone.length < 6 || phone.length > PHONE_MAX || !/^[0-9+()\-. /]+$/.test(phone))
    return { ok: false, error: 'bookingPhone' };
  if (needEmail && (email.length > EMAIL_MAX || !EMAIL.test(email)))
    return { ok: false, error: 'bookingEmail' };
  if (partySize > Math.min(settings.maxParty, PARTY_MAX))
    return { ok: false, error: 'bookingParty' };
  const ahead = daysBetween(today, day);
  if (ahead > settings.daysAhead) return { ok: false, error: 'bookingFar' };
  // Minutes from now to the booking, both on the venue's clock.
  const minutesAway = ahead * 24 * 60 + (at - nowMinutes);
  if (minutesAway < settings.noticeHours * 60) return { ok: false, error: 'bookingPast' };
  return {
    ok: true,
    value: {
      day,
      time,
      partySize,
      guestName,
      phone,
      email: needEmail ? email : null,
      note: note || null,
    },
  };
}

/** The times offered on the form: every 15 minutes from 10:00 to 23:00. */
export function slotTimes(): string[] {
  const out: string[] = [];
  for (let m = 10 * 60; m <= 23 * 60; m += SLOT_MINUTES)
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return out;
}

/** What the guest may still do with their booking. */
export function guestCanCancel(status: string, day: string, today: string): boolean {
  return (status === 'requested' || status === 'booked') && day >= today;
}
