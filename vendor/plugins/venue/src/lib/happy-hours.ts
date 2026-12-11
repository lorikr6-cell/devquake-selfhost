import { minutesNowIn, weekdayOf, todayIn } from './dates';
import { minutesOf } from './reservations';

// Happy hours (migration 0025): a timed percentage off the whole menu or one category. Pure; the
// database parts are in happy-data.ts. Times are the venue's wall clock in `venues.time_zone`.

export const MAX_RULES = 10;
export const MIN_PERCENT_BP = 100; // 1 %
export const MAX_PERCENT_BP = 9000; // 90 %
const ALL_DAYS = 0b1111111;

/** A rule as the owner types it and as it is stored. weekdays: Monday = 1 ... Sunday = 64. */
export interface HappyRule {
  name: string;
  weekdays: number;
  start: string; // HH:MM
  end: string; // HH:MM, after the start, same day
  percentBp: number;
  /** One menu category, or null for the whole menu. */
  categoryId: number | null;
}

export type HappyError = 'happyBad' | 'happyTooMany' | 'happyZone';

/** True for a real IANA time zone name. */
export function validZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || zone.length === 0 || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The owner's rules checked and cleaned; the reason when something is wrong. */
export function checkRules(
  raw: unknown,
  timeZone: unknown,
): { ok: true; rules: HappyRule[]; timeZone: string } | { ok: false; error: HappyError } {
  if (!Array.isArray(raw)) return { ok: false, error: 'happyBad' };
  if (raw.length > MAX_RULES) return { ok: false, error: 'happyTooMany' };
  if (!validZone(timeZone)) return { ok: false, error: 'happyZone' };
  const rules: HappyRule[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const name = String(r?.name ?? '')
      .trim()
      .slice(0, 60);
    const weekdays = Number(r?.weekdays);
    const start = String(r?.start ?? '');
    const end = String(r?.end ?? '');
    const percentBp = Number(r?.percentBp);
    const a = minutesOf(start);
    const b = minutesOf(end);
    const category =
      r?.categoryId === null || r?.categoryId === undefined ? null : Number(r.categoryId);
    if (
      !name ||
      !Number.isInteger(weekdays) ||
      weekdays < 1 ||
      weekdays > ALL_DAYS ||
      a === null ||
      b === null ||
      b <= a ||
      !Number.isInteger(percentBp) ||
      percentBp < MIN_PERCENT_BP ||
      percentBp > MAX_PERCENT_BP ||
      (category !== null && (!Number.isSafeInteger(category) || category <= 0))
    )
      return { ok: false, error: 'happyBad' };
    rules.push({ name, weekdays, start, end, percentBp, categoryId: category });
  }
  return { ok: true, rules, timeZone: timeZone as string };
}

/** The rule that applies to an item of `categoryId` at a weekday (0 = Monday) and minute of the day; the biggest discount wins. */
export function activeRule<R extends HappyRule>(
  rules: R[],
  categoryId: number | null,
  weekday: number,
  minutes: number,
): R | null {
  let best: R | null = null;
  for (const r of rules) {
    if (!(r.weekdays & (1 << weekday))) continue;
    if (r.categoryId !== null && r.categoryId !== categoryId) continue;
    const a = minutesOf(r.start);
    const b = minutesOf(r.end);
    if (a === null || b === null || minutes < a || minutes >= b) continue;
    if (!best || r.percentBp > best.percentBp) best = r;
  }
  return best;
}

/** A price with a percentage (basis points) off, rounded to the nearest whole minor unit, never below 0. */
export function discountedPrice(priceMinor: number, percentBp: number): number {
  return Math.max(0, Math.round((priceMinor * (10_000 - percentBp)) / 10_000));
}

/** The venue's weekday (0 = Monday) and minute of the day at `now` in its time zone. */
export function venueClock(timeZone: string | null | undefined, now: Date = new Date()) {
  return {
    weekday: weekdayOf(todayIn(timeZone ?? 'UTC', now)),
    minutes: minutesNowIn(timeZone ?? 'UTC', now),
  };
}

/** What an item costs now: the happy price when a rule applies (`wasMinor` = the list price), else the list price. */
export function priceNow(
  rules: HappyRule[],
  item: { priceMinor: number; categoryId: number | null },
  timeZone: string | null | undefined,
  now: Date = new Date(),
): { priceMinor: number; wasMinor: number | null; rule: string | null } {
  if (!rules.length) return { priceMinor: item.priceMinor, wasMinor: null, rule: null };
  const { weekday, minutes } = venueClock(timeZone, now);
  const rule = activeRule(rules, item.categoryId, weekday, minutes);
  if (!rule) return { priceMinor: item.priceMinor, wasMinor: null, rule: null };
  const price = discountedPrice(item.priceMinor, rule.percentBp);
  return price === item.priceMinor
    ? { priceMinor: price, wasMinor: null, rule: null }
    : { priceMinor: price, wasMinor: item.priceMinor, rule: rule.name };
}
