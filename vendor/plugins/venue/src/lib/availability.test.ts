import { describe, expect, it } from 'vitest';
import {
  availableTimes,
  bookingWindow,
  freeTables,
  weekHoursInput,
  type AvailabilityInput,
} from './availability';
import { tableBusy } from './reservations';

const base = (over: Partial<AvailabilityInput> = {}): AvailabilityInput => ({
  hours: { opens: '12:00', closes: '15:00' },
  party: 2,
  tables: [{ id: 1, name: 'T1', seats: 4 }],
  bookings: [],
  openBillTables: [],
  isToday: false,
  nowMinutes: 0,
  minutesToDayStart: 24 * 60,
  noticeHours: 2,
  ...over,
});

describe('bookingWindow', () => {
  it('ends an hour before closing', () => {
    expect(bookingWindow({ opens: '12:00', closes: '15:00' })).toEqual({ from: 720, to: 840 });
  });
  it('is null when closed or too short', () => {
    expect(bookingWindow(null)).toBeNull();
    expect(bookingWindow({ opens: '12:00', closes: '12:30' })).toBeNull();
  });
  it('runs to midnight when the closing time is not after the opening one', () => {
    expect(bookingWindow({ opens: '18:00', closes: '02:00' })).toEqual({ from: 1080, to: 1380 });
  });
  it('rounds the opening up to a quarter hour', () => {
    expect(bookingWindow({ opens: '12:05', closes: '15:00' })?.from).toBe(735);
  });
});

describe('availableTimes', () => {
  it('offers every quarter hour in the window', () => {
    const t = availableTimes(base());
    expect(t[0]).toBe('12:00');
    expect(t.at(-1)).toBe('14:00');
    expect(t).toHaveLength(9);
  });
  it('offers nothing on a closed day', () => {
    expect(availableTimes(base({ hours: null }))).toEqual([]);
  });
  it('hides times near another booking of the only table', () => {
    const t = availableTimes(
      base({ bookings: [{ id: 9, time: '12:00', tableId: 1, status: 'booked' }] }),
    );
    expect(t).toEqual(['13:30', '13:45', '14:00']);
  });
  it('frees the table when the booking is done, cancelled or declined', () => {
    for (const status of ['done', 'cancelled', 'declined', 'no_show'] as const) {
      const t = availableTimes(base({ bookings: [{ id: 9, time: '13:00', tableId: 1, status }] }));
      expect(t).toContain('13:00');
    }
  });
  it('a request holds the table too', () => {
    const t = availableTimes(
      base({ bookings: [{ id: 9, time: '13:00', tableId: 1, status: 'requested' }] }),
    );
    expect(t).not.toContain('13:00');
  });
  it('needs a table with enough seats', () => {
    expect(availableTimes(base({ party: 6 }))).toEqual([]);
  });
  it('uses another table when the first is held', () => {
    const input = base({
      tables: [
        { id: 1, name: 'T1', seats: 2 },
        { id: 2, name: 'T2', seats: 4 },
      ],
      bookings: [{ id: 9, time: '13:00', tableId: 1, status: 'booked' }],
    });
    expect(freeTables(input, '13:00').map((x) => x.id)).toEqual([2]);
    expect(freeTables(base({ tables: input.tables }), '13:00').map((x) => x.id)).toEqual([1, 2]);
  });
  it('keeps the notice, counted from now today', () => {
    const t = availableTimes(base({ isToday: true, nowMinutes: 11 * 60, minutesToDayStart: 0 }));
    expect(t[0]).toBe('13:00');
  });
  it('holds a table with an open bill for the next 90 minutes today', () => {
    const t = availableTimes(
      base({
        isToday: true,
        nowMinutes: 11 * 60,
        minutesToDayStart: 0,
        noticeHours: 0,
        openBillTables: [1],
      }),
    );
    expect(t[0]).toBe('12:30');
    const later = availableTimes(
      base({
        isToday: true,
        nowMinutes: 9 * 60,
        minutesToDayStart: 0,
        noticeHours: 0,
        openBillTables: [1],
      }),
    );
    expect(later[0]).toBe('12:00');
  });
  it('offers the whole window to a venue without tables', () => {
    expect(availableTimes(base({ tables: [] }))).toHaveLength(9);
  });
});

describe('tableBusy', () => {
  it('a finished booking no longer holds its table', () => {
    expect(
      tableBusy([{ id: 1, time: '13:00', tableId: 1, status: 'done' }], {
        id: null,
        time: '13:00',
        tableId: 1,
      }),
    ).toBe(false);
  });
});

describe('weekHoursInput', () => {
  const ok = Array.from({ length: 7 }, () => ({ opens: '10:00', closes: '22:00' }));
  it('accepts seven days with closed ones as null', () => {
    expect(weekHoursInput([null, ...ok.slice(1)])).toHaveLength(7);
  });
  it('rejects the wrong shape, bad times or equal times', () => {
    expect(weekHoursInput(ok.slice(1))).toBeNull();
    expect(weekHoursInput('x')).toBeNull();
    expect(weekHoursInput([{ opens: '25:00', closes: '22:00' }, ...ok.slice(1)])).toBeNull();
    expect(weekHoursInput([{ opens: '10:00', closes: '10:00' }, ...ok.slice(1)])).toBeNull();
  });
});
