import { describe, expect, it } from 'vitest';
import {
  CODE_LENGTH,
  appliedAmount,
  checkSale,
  cleanCode,
  makeCode,
  showCode,
  split,
} from './gift-cards';

describe('codes', () => {
  it('makes a code of the right length from the readable alphabet', () => {
    let n = 0;
    const code = makeCode((max) => n++ % max);
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]+$/);
  });
  it('reads a typed code loosely', () => {
    expect(cleanCode('abcde-fghjk')).toBe('ABCDEFGHJK');
    expect(cleanCode(' abcde fghjk ')).toBe('ABCDEFGHJK');
    expect(cleanCode('ABCDE-FGHJ')).toBeNull(); // too short
    expect(cleanCode('ABCDE-FGHJ0')).toBeNull(); // 0 is not in the alphabet
    expect(cleanCode(null)).toBeNull();
    expect(showCode('ABCDEFGHJK')).toBe('ABCDE-FGHJK');
  });
});

describe('sale and redemption', () => {
  it('accepts a whole positive amount and a known payment method', () => {
    expect(checkSale(5000, 'cash')).toEqual({ ok: true, amount: 5000, payment: 'cash' });
    expect(checkSale('2500', 'card')).toMatchObject({ ok: true, amount: 2500 });
  });
  it('refuses nonsense', () => {
    expect(checkSale(0, 'cash')).toEqual({ ok: false, error: 'giftAmount' });
    expect(checkSale(-5, 'cash')).toEqual({ ok: false, error: 'giftAmount' });
    expect(checkSale(10.5, 'cash')).toEqual({ ok: false, error: 'giftAmount' });
    expect(checkSale(1e12, 'cash')).toEqual({ ok: false, error: 'giftAmount' });
    expect(checkSale(1000, 'bitcoin')).toEqual({ ok: false, error: 'payment' });
  });
  it('a card pays at most what is due and at most its balance', () => {
    expect(appliedAmount(5000, 3200)).toBe(3200);
    expect(appliedAmount(1000, 3200)).toBe(1000);
    expect(appliedAmount(0, 3200)).toBe(0);
    expect(appliedAmount(-5, 3200)).toBe(0);
  });
  it('the rest goes to the chosen method only', () => {
    expect(split(2200, 'cash')).toEqual({ cash: 2200, card: 0, other: 0 });
    expect(split(0, 'card')).toEqual({ cash: 0, card: 0, other: 0 });
  });
});
