import { describe, expect, it } from 'vitest';
import {
  checkMinutes,
  isMade,
  linesFor,
  checkContact,
  checkSettings,
  cleanPhone,
  mayMove,
  meetsMinimum,
  NEXT,
  STATUSES,
} from './takeaway';

const both = { pickup: true, delivery: true };
const good = { kind: 'pickup', name: ' Anna  K ', phone: '+36 30 123 4567' };

describe('checkContact', () => {
  it('accepts a pickup without an address', () => {
    expect(checkContact(good, both)).toEqual({
      ok: true,
      contact: {
        kind: 'pickup',
        name: 'Anna K',
        phone: '+36 30 123 4567',
        address: null,
        note: null,
      },
    });
  });
  it('needs an address for a delivery', () => {
    expect(checkContact({ ...good, kind: 'delivery' }, both)).toEqual({
      ok: false,
      code: 'takeawayAddress',
    });
    const r = checkContact({ ...good, kind: 'delivery', address: 'Main St 1, Cluj' }, both);
    expect(r.ok && r.contact.address).toBe('Main St 1, Cluj');
  });
  it('refuses a kind the venue does not offer', () => {
    expect(checkContact(good, { pickup: false, delivery: true })).toEqual({
      ok: false,
      code: 'takeawayKind',
    });
    expect(checkContact({ ...good, kind: 'x' }, both)).toEqual({ ok: false, code: 'takeawayKind' });
  });
  it('refuses a short name, a bad phone and web addresses', () => {
    expect(checkContact({ ...good, name: 'A' }, both)).toEqual({ ok: false, code: 'takeawayName' });
    expect(checkContact({ ...good, name: 'see http://x.io' }, both)).toEqual({
      ok: false,
      code: 'takeawayName',
    });
    expect(checkContact({ ...good, phone: 'call me' }, both)).toEqual({
      ok: false,
      code: 'takeawayPhone',
    });
    expect(checkContact({ ...good, note: 'www.spam.com' }, both)).toEqual({
      ok: false,
      code: 'takeawayNote',
    });
  });
  it('shortens the note', () => {
    const r = checkContact({ ...good, note: 'x'.repeat(500) }, both);
    expect(r.ok && r.contact.note?.length).toBe(200);
  });
});

describe('cleanPhone', () => {
  it('needs six digits', () => {
    expect(cleanPhone('12345')).toBeNull();
    expect(cleanPhone('(0264) 123-456')).toBe('(0264) 123-456');
  });
});

describe('checkSettings', () => {
  const parse = (v: unknown) => (/^\d+$/.test(String(v)) ? Number(v) * 100 : null);
  it('reads the switches, the minimum and the time', () => {
    expect(
      checkSettings(
        { pickupOn: true, min: '10', prepMinutes: 25, deliveryNote: ' Centre only ' },
        parse,
      ),
    ).toEqual({
      pickupOn: true,
      deliveryOn: false,
      minMinor: 1000,
      prepMinutes: 25,
      deliveryNote: 'Centre only',
    });
  });
  it('refuses a bad minimum, time or link', () => {
    expect(checkSettings({ min: 'x', prepMinutes: 20 }, parse)).toBeNull();
    expect(checkSettings({ prepMinutes: 1 }, parse)).toBeNull();
    expect(checkSettings({ prepMinutes: 20, deliveryNote: 'https://a.b' }, parse)).toBeNull();
  });
});

describe('status moves', () => {
  it('goes waiting, accepted, ready, done; refusing only while waiting', () => {
    expect(mayMove('waiting', 'accepted')).toBe(true);
    expect(mayMove('waiting', 'refused')).toBe(true);
    expect(mayMove('accepted', 'refused')).toBe(false);
    expect(mayMove('accepted', 'done')).toBe(false);
    expect(mayMove('ready', 'done')).toBe(true);
    for (const s of STATUSES) expect(NEXT[s]).toBeDefined();
  });
  it('checks the minimum', () => {
    expect(meetsMinimum(900, 1000)).toBe(false);
    expect(meetsMinimum(1000, 1000)).toBe(true);
  });
});

describe('station parts', () => {
  const lines = [
    { qty: 2, name: 'Latte', note: null, priceMinor: 350, itemId: 1, station: 'coffee' },
    { qty: 1, name: 'Soup', note: null, priceMinor: 900, itemId: 2, station: 'kitchen' },
    { qty: 1, name: 'Old', note: null, priceMinor: 100 },
  ];
  it('picks the lines of a station and ignores unplaced ones', () => {
    expect(linesFor(lines, 'coffee').map((l) => l.name)).toEqual(['Latte']);
    expect(linesFor(lines, 'bar')).toEqual([]);
  });
  it('knows which stations are made', () => {
    expect(isMade('', 'kitchen')).toBe(false);
    expect(isMade('kitchen,bar', 'bar')).toBe(true);
    expect(isMade('kitchen', 'coffee')).toBe(false);
  });
});

describe('checkMinutes', () => {
  it('takes 5 to 240 and else the fallback', () => {
    expect(checkMinutes(30, 20)).toBe(30);
    expect(checkMinutes('45', 20)).toBe(45);
    expect(checkMinutes(2, 20)).toBe(20);
    expect(checkMinutes(999, 20)).toBe(20);
    expect(checkMinutes(undefined, 20)).toBe(20);
  });
});
