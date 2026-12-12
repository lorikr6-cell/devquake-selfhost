import { describe, expect, it } from 'vitest';
import { isVip, vipSlugs, vipSubject } from './vip';

describe('vip list', () => {
  it('reads slugs separated by commas, spaces or lines', () => {
    expect([...vipSlugs('cafe-roma, bar-1\nPub-Two;  x')]).toEqual([
      'cafe-roma',
      'bar-1',
      'pub-two',
      'x',
    ]);
  });
  it('ignores things that are not slugs', () => {
    expect(vipSlugs('-bad, ok, a_b, <script>, ').size).toBe(1);
    expect(vipSlugs(null).size).toBe(0);
    expect(vipSlugs('').size).toBe(0);
  });
  it('matches whole slugs only, ignoring case', () => {
    expect(isVip('cafe-roma', 'Cafe-Roma')).toBe(true);
    expect(isVip('cafe-roma', 'cafe')).toBe(false);
    expect(isVip('cafe-roma', 'cafe-roma-2')).toBe(false);
    expect(isVip(undefined, 'cafe-roma')).toBe(false);
  });
});

describe('vipSubject', () => {
  it('prefixes the venue', () => {
    expect(vipSubject('Café Roma', 'Printer  problem')).toBe('[VIP] Café Roma: Printer problem');
  });
  it('stays within 120 characters and keeps the prefix', () => {
    const s = vipSubject('A'.repeat(100), 'x'.repeat(200));
    expect(s.length).toBeLessThanOrEqual(120);
    expect(s.startsWith('[VIP] ' + 'A'.repeat(40) + ': ')).toBe(true);
  });
});
