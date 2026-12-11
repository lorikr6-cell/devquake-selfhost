// Staff clocking and hours (pure, tested): minutes worked, a month's totals per person, the month
// helpers and the CSV for payroll. Money-free: only time. No database here.

export const KEEP_DAYS = 1095; // 3 years (owner's decision)
/** An entry still open after this long is a forgotten clock-out. */
export const MAX_OPEN_MINUTES = 16 * 60;
/** One shift cannot be longer than this when a manager types it. */
export const MAX_SHIFT_MINUTES = 24 * 60;

export interface ClockEntry {
  id: number;
  staffId: number | null;
  name: string;
  day: string; // YYYY-MM-DD, the venue's day of clocking in
  clockIn: string; // ISO, UTC
  clockOut: string | null;
  autoClosed: boolean;
  editedBy: string | null;
  note: string | null;
}

/** Whole minutes between two instants (0 when the end is not after the start). */
export function minutesBetween(from: string | Date, to: string | Date): number {
  const ms = new Date(to).getTime() - new Date(from).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 60000) : 0;
}

/** What an entry counts for: closed entries only; an open one is not counted until it is closed. */
export function entryMinutes(e: Pick<ClockEntry, 'clockIn' | 'clockOut' | 'autoClosed'>): number {
  if (!e.clockOut || e.autoClosed) return 0;
  return minutesBetween(e.clockIn, e.clockOut);
}

/** 455 → "7:35". */
export function formatHours(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/** A forgotten clock-out: still open after MAX_OPEN_MINUTES. */
export function isStale(e: Pick<ClockEntry, 'clockOut'> & { clockIn: string }, now: Date): boolean {
  return !e.clockOut && minutesBetween(e.clockIn, now) > MAX_OPEN_MINUTES;
}

export interface PersonTotal {
  key: string;
  name: string;
  minutes: number;
  days: number;
  entries: number;
  open: boolean;
  /** Entries a manager still has to fix (closed automatically). */
  toFix: number;
}

/** A month's entries added up per person (by staff id; a removed person's entries by name), longest first. */
export function totalsOf(entries: ClockEntry[]): PersonTotal[] {
  const by = new Map<string, PersonTotal & { daySet: Set<string> }>();
  for (const e of entries) {
    const key = e.staffId === null ? `n:${e.name}` : `s:${e.staffId}`;
    let p = by.get(key);
    if (!p) {
      p = {
        key,
        name: e.name,
        minutes: 0,
        days: 0,
        entries: 0,
        open: false,
        toFix: 0,
        daySet: new Set(),
      };
      by.set(key, p);
    }
    p.minutes += entryMinutes(e);
    p.entries += 1;
    p.daySet.add(e.day);
    if (!e.clockOut) p.open = true;
    if (e.autoClosed) p.toFix += 1;
  }
  return [...by.values()]
    .map(({ daySet, ...p }) => ({ ...p, days: daySet.size }))
    .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name));
}

/** A manager's typed shift: it ends after it starts, is not in the future and is not longer than a day. */
export function checkTimes(
  clockIn: Date | null,
  clockOut: Date | null,
  now: Date,
): 'badTime' | 'endBeforeStart' | 'tooLong' | 'future' | null {
  if (!clockIn || !clockOut) return 'badTime';
  if (clockOut.getTime() <= clockIn.getTime()) return 'endBeforeStart';
  if (clockOut.getTime() > now.getTime() + 60_000) return 'future';
  if (minutesBetween(clockIn, clockOut) > MAX_SHIFT_MINUTES) return 'tooLong';
  return null;
}

/** "YYYY-MM" from a query value, else the month of `today` ("YYYY-MM-DD"); never after today's month. */
export function monthOf(raw: unknown, today: string): string {
  const current = today.slice(0, 7);
  if (typeof raw !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return current;
  const year = Number(raw.slice(0, 4));
  return year < 2000 || raw > current ? current : raw;
}

/** The first and last calendar day of a "YYYY-MM". */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

/** The month before or after (delta −1 or +1). */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** A CSV cell: quoted when needed, and a leading = + - @ made harmless (spreadsheet formulas). */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s) && typeof value === 'string') s = `'${s}`;
  return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvOf(header: string[], rows: (string | number)[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
