import { describe, expect, it } from 'vitest';
import {
  checkShift,
  endsNextDay,
  plannedTotals,
  rangeLabel,
  shiftMinutes,
  weekDays,
  weekOf,
  type PlannedShift,
} from './rota';

const shift = (over: Partial<PlannedShift>): PlannedShift => ({
  id: 1,
  staffId: 1,
  name: 'Ana',
  day: '2026-12-07',
  start: '08:00',
  end: '16:00',
  note: null,
  ...over,
});

describe('shift length', () => {
  it('counts a day shift and one that crosses midnight', () => {
    expect(shiftMinutes('08:00', '16:30')).toBe(510);
    expect(shiftMinutes('22:00', '02:00')).toBe(240);
  });
  it('rejects equal and invalid times', () => {
    expect(shiftMinutes('08:00', '08:00')).toBeNull();
    expect(shiftMinutes('8:00', '16:00')).toBeNull();
    expect(shiftMinutes('08:00', '24:00')).toBeNull();
  });
  it('checks a typed shift', () => {
    expect(checkShift('08:00', '16:00')).toBeNull();
    expect(checkShift('22:00', '04:00')).toBeNull();
    expect(checkShift('08:00', '08:00')).toBe('sameTime');
    expect(checkShift('08:00', 'x')).toBe('badTime');
    expect(checkShift('06:00', '23:30')).toBe('shiftTooLong');
  });
  it('labels the range and knows the next day', () => {
    expect(rangeLabel({ start: '08:00', end: '16:00' })).toBe('08:00–16:00');
    expect(endsNextDay({ start: '22:00', end: '02:00' })).toBe(true);
    expect(endsNextDay({ start: '08:00', end: '16:00' })).toBe(false);
  });
});

describe('weeks', () => {
  it('finds the Monday of the week asked for, else of today', () => {
    expect(weekOf('2026-12-10', '2026-12-01')).toBe('2026-12-07');
    expect(weekOf('2026-12-13', '2026-12-01')).toBe('2026-12-07');
    expect(weekOf('nonsense', '2026-12-09')).toBe('2026-12-07');
    expect(weekOf(undefined, '2026-12-14')).toBe('2026-12-14');
  });
  it('lists seven days across a month end', () => {
    expect(weekDays('2026-12-28')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });
});

describe('plannedTotals', () => {
  it('adds up planned minutes per person', () => {
    const rows = plannedTotals([
      shift({ id: 1 }),
      shift({ id: 2, day: '2026-12-08', start: '22:00', end: '02:00' }),
      shift({ id: 3, staffId: 2, name: 'Bo', start: '10:00', end: '12:00' }),
      shift({ id: 4, staffId: null, name: 'Gone', start: '10:00', end: '11:00' }),
    ]);
    expect(rows[0]).toMatchObject({ name: 'Ana', minutes: 720, shifts: 2 });
    expect(rows.map((r) => r.name)).toEqual(['Ana', 'Bo', 'Gone']);
  });
});
