// Takeaway and delivery orders from the venue page (0.99.0): pure checks. The guest gives a name and a phone number
// (and, for a delivery, an address); the venue accepts or refuses and the guest pays when it is handed over, or by card when ordering if the venue offers it (0.117.0).

export type TakeawayKind = 'pickup' | 'delivery';
export const NAME_MAX = 60;
export const PHONE_MAX = 30;
export const ADDRESS_MAX = 200;
export const NOTE_MAX = 200;
export const DELIVERY_NOTE_MAX = 300;
export const PREP_MIN = 5;
export const PREP_MAX = 240;
/** At most this many orders waiting at the venue, per phone number, and placed in an hour. */
export const WAITING_MAX = 30;
export const PER_PHONE_WAITING = 2;
export const PER_HOUR_MAX = 30;
/** Orders (with the guest's contact) are deleted after this many days. */
export const KEEP_DAYS = 30;
export const STATUSES = [
  'waiting',
  'accepted',
  'ready',
  'done',
  'refused',
  'unpaid',
  'cancelled',
] as const;
/** Paying by card when ordering: not offered, the guest may, or the order is only sent once paid. */
export const ONLINE_PAYS = ['off', 'may', 'required'] as const;
export type OnlinePay = (typeof ONLINE_PAYS)[number];
export type TakeawayStatus = (typeof STATUSES)[number];

export interface Contact {
  kind: TakeawayKind;
  name: string;
  phone: string;
  address: string | null;
  note: string | null;
}

export type ContactResult = { ok: true; contact: Contact } | { ok: false; code: string };

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
/** Web addresses are refused in every free field (the same rule as the booking form). */
const hasLink = (s: string) => /https?:|www\.|\.[a-z]{2,}\//i.test(s);

/** The phone as typed, when it holds only digits and the usual signs and at least 6 digits. */
export function cleanPhone(v: unknown): string | null {
  const s = clean(v, PHONE_MAX);
  if (!/^[0-9+()\-./ ]+$/.test(s)) return null;
  return s.replace(/\D/g, '').length >= 6 ? s : null;
}

/** The guest's contact, checked against what the venue offers. Error codes are texts of the `errors` group. */
export function checkContact(
  raw: unknown,
  offers: { pickup: boolean; delivery: boolean },
): ContactResult {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const kind = r.kind === 'delivery' ? 'delivery' : r.kind === 'pickup' ? 'pickup' : null;
  if (!kind || !offers[kind]) return { ok: false, code: 'takeawayKind' };
  const name = clean(r.name, NAME_MAX);
  if (name.length < 2 || hasLink(name)) return { ok: false, code: 'takeawayName' };
  const phone = cleanPhone(r.phone);
  if (!phone) return { ok: false, code: 'takeawayPhone' };
  let address: string | null = null;
  if (kind === 'delivery') {
    address = clean(r.address, ADDRESS_MAX);
    if (address.length < 5 || hasLink(address)) return { ok: false, code: 'takeawayAddress' };
  }
  const note = clean(r.note, NOTE_MAX);
  if (hasLink(note)) return { ok: false, code: 'takeawayNote' };
  return { ok: true, contact: { kind, name, phone, address, note: note || null } };
}

export interface TakeawaySettings {
  pickupOn: boolean;
  deliveryOn: boolean;
  minMinor: number;
  prepMinutes: number;
  deliveryNote: string;
}

export const NO_TAKEAWAY: TakeawaySettings = {
  pickupOn: false,
  deliveryOn: false,
  minMinor: 0,
  prepMinutes: 20,
  deliveryNote: '',
};

/** The owner's settings, checked. `parse` turns the typed minimum into minor units (null when it is not an amount). */
export function checkSettings(
  raw: unknown,
  parse: (v: unknown) => number | null,
): TakeawaySettings | null {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const minTyped = String(r.min ?? '').trim();
  const minMinor = minTyped === '' ? 0 : parse(minTyped);
  const prep = Math.round(Number(r.prepMinutes));
  const note = clean(r.deliveryNote, DELIVERY_NOTE_MAX);
  if (minMinor === null || !Number.isFinite(prep) || prep < PREP_MIN || prep > PREP_MAX)
    return null;
  if (hasLink(note)) return null;
  return {
    pickupOn: r.pickupOn === true,
    deliveryOn: r.deliveryOn === true,
    minMinor,
    prepMinutes: prep,
    deliveryNote: note,
  };
}

/**
 * The smallest order: the owner's own minimum, but with card payment when ordering never below the smallest amount
 * a card can be charged (`cardMin`), so every order can be paid.
 */
export const minimumOrder = (min: number, pay: OnlinePay, cardMin: number) =>
  pay === 'off' ? min : Math.max(min, cardMin);

/** How an order was paid: by card when ordering, or as the staff recorded it on its bill. */
export type PaidBy = 'online' | 'cash' | 'card' | 'other';

export const paidBy = (o: {
  paid?: boolean;
  payment?: 'cash' | 'card' | 'other' | null;
}): PaidBy | null => (o.paid ? 'online' : (o.payment ?? null));

/** A bill paid "another way" says how, in a few words. */
export const PAY_NOTE_MAX = 120;
export const cleanPayNote = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, PAY_NOTE_MAX) : '';
  return s.length >= 2 ? s : null;
};

export const offersAny = (s: TakeawaySettings) => s.pickupOn || s.deliveryOn;
export const meetsMinimum = (total: number, min: number) => total >= min;

/** What the staff may do next with an order (a refusal only while it waits). */
export const NEXT: Record<TakeawayStatus, TakeawayStatus[]> = {
  waiting: ['accepted', 'refused'],
  accepted: ['ready'],
  ready: ['done'],
  done: [],
  refused: [],
  // Waits for the guest's payment: only Stripe's confirmation moves it on, never the staff.
  unpaid: [],
  // Cancelling has its own route (a reason, a refund): never a plain move.
  cancelled: [],
};
export const mayMove = (from: TakeawayStatus, to: TakeawayStatus) => NEXT[from].includes(to);

/** How the money of a cancelled or refunded order went back; 'due': a card payment still to be refunded. */
export type MoneyBack = 'due' | 'stripe' | 'cash' | 'card' | 'other';
export const CANCEL_REASON_MAX = 120;

/** A line of an order as it is kept: the item (0 when unknown), its station and what the guest wished. */
export interface KeptLine {
  qty: number;
  name: string;
  note: string | null;
  priceMinor: number;
  itemId?: number;
  station?: string;
  /** The dish's VAT rate when it was ordered (0.107.0), for the bill; basis points. */
  vatRate?: number;
}

export const STATION_NAMES = ['kitchen', 'bar', 'coffee'] as const;

/** The lines a station has to make (orders placed before 0.102.0 carry no station and show nowhere). */
export const linesFor = (lines: KeptLine[], station: string) =>
  lines.filter((l) => l.station === station);

/** Whether a station's part is already made, from the `made` list ("kitchen,bar"). */
export const isMade = (made: string, station: string) => made.split(',').includes(station);

/** The minutes the staff say an order will take: a whole number from PREP_MIN to PREP_MAX, else `fallback`. */
export function checkMinutes(raw: unknown, fallback: number): number {
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n >= PREP_MIN && n <= PREP_MAX ? n : fallback;
}
