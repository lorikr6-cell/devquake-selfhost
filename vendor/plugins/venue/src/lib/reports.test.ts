import { describe, expect, it } from 'vitest';
import { availability, mondayOf, periodsOf, priceUnit, worthOf, type DaySales } from './reports';

const day = (d: string, gross: number): DaySales => ({
  day: d,
  bills: 1,
  gross,
  net: gross,
  tip: 0,
  cash: gross,
  card: 0,
  other: 0,
});

describe('reports', () => {
  it('adds days up by week (Monday first) and month', () => {
    expect(mondayOf('2026-12-13')).toBe('2026-12-07');
    expect(mondayOf('2026-12-07')).toBe('2026-12-07');
    const days = [day('2026-11-30', 5), day('2026-12-06', 7), day('2026-12-07', 11)];
    expect(periodsOf(days, 'week').map((p) => [p.key, p.gross, p.bills])).toEqual([
      ['2026-11-30', 12, 2],
      ['2026-12-07', 11, 1],
    ]);
    expect(periodsOf(days, 'month').map((p) => [p.key, p.gross])).toEqual([
      ['2026-11', 5],
      ['2026-12', 18],
    ]);
  });

  it('says what is out or low, and what it is worth', () => {
    expect(availability({ stock: 0, dailyTarget: 0 })).toBe('out');
    expect(availability({ stock: 2, dailyTarget: 3 })).toBe('low');
    expect(availability({ stock: 3, dailyTarget: 3 })).toBe('ok');
    expect(priceUnit('g')).toEqual({ per: 'kg', factor: 1000 });
    expect(worthOf(500, 9)).toBe(4500);
    expect(worthOf(5, null)).toBeNull();
  });
});
