// The daily closing (pure, tested): what the cash drawer should hold, and the difference.

export const NOTE_MAX_CLOSING = 200;

/** Cash expected in the drawer: the float it started with plus the day's cash payments. */
export const expectedCash = (floatMinor: number, cashMinor: number) => floatMinor + cashMinor;

/** Counted minus expected: positive is too much, negative is missing. */
export const cashDifference = (counted: number, expected: number) => counted - expected;

export interface ClosingInput {
  floatMinor: number;
  countedMinor: number;
  note: string;
}

/** The closing form's numbers (whole minor units, never negative) and a trimmed note. */
export function checkClosing(raw: {
  floatMinor?: unknown;
  countedMinor?: unknown;
  note?: unknown;
}): ClosingInput | null {
  const money = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : NaN);
  const floatMinor = raw.floatMinor === undefined ? 0 : money(raw.floatMinor);
  const countedMinor = money(raw.countedMinor);
  if (!(floatMinor >= 0) || !(countedMinor >= 0)) return null;
  const note = typeof raw.note === 'string' ? raw.note.replace(/\s+/g, ' ').trim() : '';
  return { floatMinor, countedMinor, note: note.slice(0, NOTE_MAX_CLOSING) };
}
