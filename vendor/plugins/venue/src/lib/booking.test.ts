import { describe, expect, it } from 'vitest';
import {
  BOOKING_CODE,
  DEFAULT_BOOKING,
  bookingSettingsInput,
  checkOnline,
  codeFromBytes,
  guestCanCancel,
  slotTimes,
} from './booking';
import { daysBetween } from './dates';

const on = { ...DEFAULT_BOOKING, online: true };
const base = {
  day: '2026-12-20',
  time: '19:00',
  partySize: 4,
  guestName: ' Ana  Pop ',
  phone: '+40 721 234 567',
  note: '',
};
const check = (over: Record<string, unknown> = {}, settings = on, nowMin = 12 * 60) =>
  checkOnline({ ...base, ...over }, settings, '2026-12-15', nowMin, daysBetween);

describe('checkOnline', () => {
  it('accepts a normal request and tidies the text', () => {
    const r = check();
    expect(r).toEqual({
      ok: true,
      value: {
        day: '2026-12-20',
        time: '19:00',
        partySize: 4,
        guestName: 'Ana Pop',
        phone: '+40 721 234 567',
        email: null,
        note: null,
      },
    });
  });
  it('refuses a bot (the hidden field is filled) and bad values', () => {
    expect(check({ website: 'http://x' })).toMatchObject({ ok: false, error: 'bookingBad' });
    expect(check({ time: '19:10' })).toMatchObject({ ok: false, error: 'bookingBad' });
    expect(check({ day: '2026-02-30' })).toMatchObject({ ok: false, error: 'bookingBad' });
    expect(check({ partySize: 0 })).toMatchObject({ ok: false, error: 'bookingBad' });
    expect(check({ partySize: '4' })).toMatchObject({ ok: false, error: 'bookingBad' });
    expect(check({ guestName: '  ' })).toMatchObject({ ok: false, error: 'bookingBad' });
  });
  it('asks for an email address only when the host can send it', () => {
    expect(
      checkOnline(
        { ...base, email: ' Ana@Example.com ' },
        on,
        '2026-12-15',
        720,
        daysBetween,
        true,
      ),
    ).toMatchObject({ ok: true, value: { email: 'ana@example.com' } });
    for (const email of ['', 'nope', 'a@b', 'a b@c.de', '<x>@c.de'])
      expect(
        checkOnline({ ...base, email }, on, '2026-12-15', 720, daysBetween, true),
      ).toMatchObject({ ok: false, error: 'bookingEmail' });
    expect(check({ email: 'garbage' })).toMatchObject({ ok: true, value: { email: null } });
  });
  it('needs a real phone number', () => {
    expect(check({ phone: '' })).toMatchObject({ ok: false, error: 'bookingPhone' });
    expect(check({ phone: '12' })).toMatchObject({ ok: false, error: 'bookingPhone' });
    expect(check({ phone: 'call me' })).toMatchObject({ ok: false, error: 'bookingPhone' });
  });
  it('keeps to the owner’s limits', () => {
    expect(check({ partySize: 9 })).toMatchObject({ ok: false, error: 'bookingParty' });
    expect(check({ partySize: 6 }, { ...on, maxParty: 6 }).ok).toBe(true);
    expect(check({ day: '2027-03-01' })).toMatchObject({ ok: false, error: 'bookingFar' });
  });
  it('wants the notice, on the venue’s clock', () => {
    // Today 12:00, notice 2 h: 13:45 is too soon, 14:00 is fine.
    expect(check({ day: '2026-12-15', time: '13:45' })).toMatchObject({
      ok: false,
      error: 'bookingPast',
    });
    expect(check({ day: '2026-12-15', time: '14:00' }).ok).toBe(true);
    expect(check({ day: '2026-12-14', time: '19:00' })).toMatchObject({
      ok: false,
      error: 'bookingPast',
    });
    expect(check({ day: '2026-12-15', time: '12:30' }, { ...on, noticeHours: 0 }).ok).toBe(true);
  });
});

describe('settings', () => {
  it('takes only the offered values and keeps the rest', () => {
    expect(bookingSettingsInput({ online: true }, DEFAULT_BOOKING)).toEqual({
      ...DEFAULT_BOOKING,
      online: true,
    });
    expect(bookingSettingsInput({ maxParty: 12, noticeHours: 24 }, on)).toMatchObject({
      maxParty: 12,
      noticeHours: 24,
      online: true,
    });
    expect(bookingSettingsInput({ maxParty: 7 }, on)).toBeNull();
    expect(bookingSettingsInput({ online: 'yes' }, on)).toBeNull();
  });
});

describe('codes and slots', () => {
  it('makes a 16-character code with no look-alikes', () => {
    const code = codeFromBytes(Array.from({ length: 16 }, (_, i) => i * 17));
    expect(BOOKING_CODE.test(code)).toBe(true);
    expect(code).not.toMatch(/[ilo01]/);
  });
  it('offers times every quarter hour', () => {
    const s = slotTimes();
    expect(s[0]).toBe('10:00');
    expect(s).toContain('19:15');
    expect(s.at(-1)).toBe('23:00');
  });
  it('lets a guest cancel what is still to come', () => {
    expect(guestCanCancel('requested', '2026-12-20', '2026-12-15')).toBe(true);
    expect(guestCanCancel('booked', '2026-12-15', '2026-12-15')).toBe(true);
    expect(guestCanCancel('seated', '2026-12-20', '2026-12-15')).toBe(false);
    expect(guestCanCancel('booked', '2026-12-14', '2026-12-15')).toBe(false);
  });
});
