import { describe, expect, it } from 'vitest';
import {
  checkTimes,
  csvCell,
  csvOf,
  entryMinutes,
  formatHours,
  isStale,
  minutesBetween,
  monthOf,
  monthRange,
  shiftMonth,
  totalsOf,
  type ClockEntry,
} from './clock';

const entry = (over: Partial<ClockEntry>): ClockEntry => ({
  id: 1,
  staffId: 1,
  name: 'Ana',
  day: '2026-12-01',
  clockIn: '2026-12-01T08:00:00Z',
  clockOut: '2026-12-01T16:30:00Z',
  autoClosed: false,
  editedBy: null,
  note: null,
  ...over,
});

describe('minutes and hours', () => {
  it('counts whole minutes and never negative', () => {
    expect(minutesBetween('2026-12-01T08:00:00Z', '2026-12-01T16:30:59Z')).toBe(510);
    expect(minutesBetween('2026-12-01T09:00:00Z', '2026-12-01T08:00:00Z')).toBe(0);
  });
  it('counts closed entries only, and an automatically closed one as nothing', () => {
    expect(entryMinutes(entry({}))).toBe(510);
    expect(entryMinutes(entry({ clockOut: null }))).toBe(0);
    expect(entryMinutes(entry({ autoClosed: true, clockOut: '2026-12-01T08:00:00Z' }))).toBe(0);
  });
  it('writes hours and minutes', () => {
    expect(formatHours(455)).toBe('7:35');
    expect(formatHours(0)).toBe('0:00');
    expect(formatHours(6000)).toBe('100:00');
  });
  it('knows a forgotten clock-out', () => {
    const now = new Date('2026-12-02T09:00:00Z');
    expect(isStale({ clockIn: '2026-12-01T08:00:00Z', clockOut: null }, now)).toBe(true);
    expect(isStale({ clockIn: '2026-12-02T07:00:00Z', clockOut: null }, now)).toBe(false);
    expect(
      isStale({ clockIn: '2026-12-01T08:00:00Z', clockOut: '2026-12-01T16:00:00Z' }, now),
    ).toBe(false);
  });
});

describe('totalsOf', () => {
  it('adds up per person, counts days and flags what needs fixing', () => {
    const rows = totalsOf([
      entry({ id: 1 }),
      entry({
        id: 2,
        day: '2026-12-01',
        clockIn: '2026-12-01T18:00:00Z',
        clockOut: '2026-12-01T20:00:00Z',
      }),
      entry({ id: 3, day: '2026-12-02', clockIn: '2026-12-02T08:00:00Z', clockOut: null }),
      entry({ id: 4, staffId: 2, name: 'Bo', autoClosed: true, clockOut: '2026-12-01T08:00:00Z' }),
      entry({ id: 5, staffId: null, name: 'Gone', clockOut: '2026-12-01T09:00:00Z' }),
    ]);
    const ana = rows.find((r) => r.name === 'Ana')!;
    expect(ana).toMatchObject({ minutes: 630, days: 2, entries: 3, open: true, toFix: 0 });
    expect(rows.find((r) => r.name === 'Bo')).toMatchObject({ minutes: 0, toFix: 1, open: false });
    expect(rows.find((r) => r.name === 'Gone')?.minutes).toBe(60);
    expect(rows[0]!.name).toBe('Ana');
  });
});

describe('checkTimes', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  const d = (s: string) => new Date(s);
  it('accepts a normal shift', () => {
    expect(checkTimes(d('2026-12-10T06:00:00Z'), d('2026-12-10T11:00:00Z'), now)).toBeNull();
  });
  it('rejects the rest', () => {
    expect(checkTimes(null, d('2026-12-10T11:00:00Z'), now)).toBe('badTime');
    expect(checkTimes(d('2026-12-10T11:00:00Z'), d('2026-12-10T10:00:00Z'), now)).toBe(
      'endBeforeStart',
    );
    expect(checkTimes(d('2026-12-10T10:00:00Z'), d('2026-12-10T13:00:00Z'), now)).toBe('future');
    expect(checkTimes(d('2026-12-08T10:00:00Z'), d('2026-12-09T11:00:00Z'), now)).toBe('tooLong');
  });
});

describe('months', () => {
  it('takes a valid month, else the current one, never a later one', () => {
    expect(monthOf('2026-11', '2026-12-10')).toBe('2026-11');
    expect(monthOf('2027-01', '2026-12-10')).toBe('2026-12');
    expect(monthOf('2026-13', '2026-12-10')).toBe('2026-12');
    expect(monthOf(undefined, '2026-12-10')).toBe('2026-12');
  });
  it('gives the first and last day, leap years included', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(monthRange('2028-02').to).toBe('2028-02-29');
  });
  it('moves across a year', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
});

describe('csv', () => {
  it('quotes and defuses formulas', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell(-5)).toBe('-5');
  });
  it('writes rows with CRLF', () => {
    expect(csvOf(['A', 'B'], [['x', 1]])).toBe('A,B\r\nx,1\r\n');
  });
});
