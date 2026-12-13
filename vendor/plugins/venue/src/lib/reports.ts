// The reports' sums (pure, tested): takings by week and month, what is in stock and what it is worth.

import type { Ingredient, Unit } from './stock';

export interface DaySales {
  day: string; // YYYY-MM-DD
  bills: number;
  gross: number;
  net: number;
  tip: number;
  cash: number;
  card: number;
  other: number;
}

export interface Period extends Omit<DaySales, 'day'> {
  /** The Monday of a week (YYYY-MM-DD) or a month (YYYY-MM). */
  key: string;
}

const EMPTY = { bills: 0, gross: 0, net: 0, tip: 0, cash: 0, card: 0, other: 0 };
const SUMS = Object.keys(EMPTY) as (keyof typeof EMPTY)[];

export function addDaysUp(days: DaySales[]): Omit<Period, 'key'> {
  const total = { ...EMPTY };
  for (const d of days) for (const k of SUMS) total[k] += d[k];
  return total;
}

/** The Monday of the week a calendar day is in. */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Days added up by week (Monday first) or by month, oldest first. */
export function periodsOf(days: DaySales[], by: 'week' | 'month'): Period[] {
  const found = new Map<string, DaySales[]>();
  for (const d of days) {
    const key = by === 'week' ? mondayOf(d.day) : d.day.slice(0, 7);
    found.set(key, [...(found.get(key) ?? []), d]);
  }
  return [...found.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => ({ key, ...addDaysUp(list) }));
}

export type Availability = 'out' | 'low' | 'ok';

/** Out: none left. Low: under the daily level (when one is set). */
export const availability = (i: Pick<Ingredient, 'stock' | 'dailyTarget'>): Availability =>
  i.stock <= 0 ? 'out' : i.stock < i.dailyTarget ? 'low' : 'ok';

/** Prices are typed per kilogram or litre, not per gram or millilitre. */
export const priceUnit = (unit: Unit): { per: Unit; factor: number } =>
  unit === 'g'
    ? { per: 'kg', factor: 1000 }
    : unit === 'ml'
      ? { per: 'l', factor: 1000 }
      : { per: unit, factor: 1 };

/** What a quantity is worth at a price for one unit; null without a price. */
export const worthOf = (qty: number, unitCost: number | null): number | null =>
  unitCost === null ? null : Math.round(qty * unitCost);
