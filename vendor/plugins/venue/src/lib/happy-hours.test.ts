import { describe, expect, it } from 'vitest';
import {
  activeRule,
  checkRules,
  discountedPrice,
  priceNow,
  validZone,
  type HappyRule,
} from './happy-hours';

const rule = (over: Partial<HappyRule> = {}): HappyRule => ({
  name: 'Happy hour',
  weekdays: 0b0011111, // Mon-Fri
  start: '17:00',
  end: '19:00',
  percentBp: 2000,
  categoryId: null,
  ...over,
});

describe('checkRules', () => {
  it('accepts a good rule and cleans the name', () => {
    const r = checkRules([{ ...rule(), name: '  Happy  ' }], 'Europe/Budapest');
    expect(r).toMatchObject({ ok: true, timeZone: 'Europe/Budapest' });
    if (r.ok) expect(r.rules[0]!.name).toBe('Happy');
  });
  it('refuses what cannot work', () => {
    const bad = (over: Record<string, unknown>) =>
      checkRules([{ ...rule(), ...over }], 'UTC').ok === false;
    expect(bad({ name: '' })).toBe(true);
    expect(bad({ weekdays: 0 })).toBe(true);
    expect(bad({ weekdays: 128 })).toBe(true);
    expect(bad({ start: '19:00', end: '17:00' })).toBe(true);
    expect(bad({ end: '17:00' })).toBe(true);
    expect(bad({ percentBp: 50 })).toBe(true);
    expect(bad({ percentBp: 9500 })).toBe(true);
    expect(bad({ categoryId: -3 })).toBe(true);
    expect(checkRules('x', 'UTC')).toEqual({ ok: false, error: 'happyBad' });
    expect(checkRules([], 'Mars/Base')).toEqual({ ok: false, error: 'happyZone' });
    expect(
      checkRules(
        Array.from({ length: 11 }, () => rule()),
        'UTC',
      ),
    ).toEqual({
      ok: false,
      error: 'happyTooMany',
    });
  });
  it('knows real time zones', () => {
    expect(validZone('Europe/Bucharest')).toBe(true);
    expect(validZone('Nope/Nowhere')).toBe(false);
    expect(validZone(5)).toBe(false);
  });
});

describe('activeRule', () => {
  it('applies on its days, inside its hours (the end is exclusive)', () => {
    const rs = [rule()];
    expect(activeRule(rs, 1, 0, 17 * 60)).not.toBeNull(); // Monday 17:00
    expect(activeRule(rs, 1, 0, 18 * 60 + 59)).not.toBeNull();
    expect(activeRule(rs, 1, 0, 19 * 60)).toBeNull();
    expect(activeRule(rs, 1, 0, 16 * 60 + 59)).toBeNull();
    expect(activeRule(rs, 1, 5, 18 * 60)).toBeNull(); // Saturday
  });
  it('a category rule only applies to that category; the biggest discount wins', () => {
    const rs = [rule({ percentBp: 1000 }), rule({ percentBp: 3000, categoryId: 4, name: 'Beer' })];
    expect(activeRule(rs, 4, 1, 18 * 60)?.name).toBe('Beer');
    expect(activeRule(rs, 5, 1, 18 * 60)?.percentBp).toBe(1000);
  });
});

describe('prices', () => {
  it('takes the percentage off and rounds to the minor unit', () => {
    expect(discountedPrice(1000, 2000)).toBe(800);
    expect(discountedPrice(333, 3333)).toBe(222);
    expect(discountedPrice(1, 9000)).toBe(0);
  });
  it('priceNow uses the venue’s clock, not the server’s', () => {
    // 2026-12-07 is a Monday. 16:30 UTC is 17:30 in Budapest (winter) but 16:30 in UTC.
    const now = new Date('2026-12-07T16:30:00Z');
    const item = { priceMinor: 1000, categoryId: 1 };
    expect(priceNow([rule()], item, 'Europe/Budapest', now)).toEqual({
      priceMinor: 800,
      wasMinor: 1000,
      rule: 'Happy hour',
    });
    expect(priceNow([rule()], item, 'UTC', now)).toEqual({
      priceMinor: 1000,
      wasMinor: null,
      rule: null,
    });
    expect(priceNow([], item, 'UTC', now).priceMinor).toBe(1000);
  });
});
