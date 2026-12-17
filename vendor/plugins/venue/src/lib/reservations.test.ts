import { describe, expect, it } from 'vitest';
import { daysBetween } from './dates';
import { checkReservation, checkReservationEdit, minutesOf, tableBusy } from './reservations';

const today = '2026-11-11';
const ok = { day: '2026-11-12', time: '19:30', partySize: 4, guestName: '  Ana  Pop ', tableId: 3 };

describe('checkReservation', () => {
  it('accepts a booking and tidies the text', () => {
    const r = checkReservation(
      { ...ok, phone: '+40 722 123 456', note: ' window ' },
      today,
      daysBetween,
    );
    expect(r).toEqual({
      ok: true,
      value: {
        day: '2026-11-12',
        time: '19:30',
        partySize: 4,
        tableId: 3,
        guestName: 'Ana Pop',
        phone: '+40 722 123 456',
        note: 'window',
      },
    });
  });

  it('allows today, refuses the past and a day too far ahead', () => {
    expect(checkReservation({ ...ok, day: today }, today, daysBetween).ok).toBe(true);
    expect(checkReservation({ ...ok, day: '2026-11-10' }, today, daysBetween)).toEqual({
      ok: false,
      error: 'reservationPast',
    });
    expect(checkReservation({ ...ok, day: '2028-01-01' }, today, daysBetween)).toEqual({
      ok: false,
      error: 'reservationFar',
    });
  });

  it('a change keeps a past day (a late correction) and refuses one too far ahead', () => {
    expect(checkReservationEdit({ ...ok, day: '2026-11-10' }, today, daysBetween).ok).toBe(true);
    expect(checkReservationEdit({ ...ok, day: today }, today, daysBetween).ok).toBe(true);
    expect(checkReservationEdit({ ...ok, day: '2028-01-01' }, today, daysBetween)).toEqual({
      ok: false,
      error: 'reservationFar',
    });
  });

  it('refuses bad times, sizes, names, phones and tables', () => {
    for (const bad of [
      { time: '24:00' },
      { time: '9:30' },
      { partySize: 0 },
      { partySize: 51 },
      { partySize: 2.5 },
      { guestName: '   ' },
      { guestName: 'x'.repeat(81) },
      { phone: 'call me' },
      { note: 'x'.repeat(201) },
      { tableId: -2 },
      { day: '2026-02-30' },
    ]) {
      expect(checkReservation({ ...ok, ...bad }, today, daysBetween), JSON.stringify(bad)).toEqual({
        ok: false,
        error: 'reservationBad',
      });
    }
  });

  it('reads times of day', () => {
    expect(minutesOf('00:00')).toBe(0);
    expect(minutesOf('19:30')).toBe(1170);
    expect(minutesOf('7:30')).toBeNull();
  });
});

describe('tableBusy', () => {
  const others = [
    { id: 1, time: '19:00', tableId: 3, status: 'booked' as const },
    { id: 2, time: '12:00', tableId: 3, status: 'seated' as const },
    { id: 3, time: '19:30', tableId: 3, status: 'cancelled' as const },
    { id: 4, time: '19:30', tableId: 5, status: 'booked' as const },
  ];
  it('holds a table for 90 minutes around a booking', () => {
    expect(tableBusy(others, { id: null, time: '20:15', tableId: 3 })).toBe(true);
    expect(tableBusy(others, { id: null, time: '20:30', tableId: 3 })).toBe(false);
    expect(tableBusy(others, { id: null, time: '17:31', tableId: 3 })).toBe(true);
  });
  it('ignores cancelled bookings, other tables, itself and no table', () => {
    expect(tableBusy(others, { id: null, time: '19:30', tableId: 4 })).toBe(false);
    expect(tableBusy(others, { id: 1, time: '19:00', tableId: 3 })).toBe(false);
    expect(tableBusy(others, { id: null, time: '19:00', tableId: null })).toBe(false);
  });
});
