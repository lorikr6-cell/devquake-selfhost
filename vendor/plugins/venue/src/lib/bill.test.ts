import { describe, expect, it } from 'vitest';
import {
  BILL_CODE,
  TABLE_CODE,
  billTotals,
  checkDiscount,
  discountShares,
  netOf,
  newCode,
  tipFor,
} from './bill';
import type { TipSettings } from './model';

const percent: TipSettings = { tipMode: 'percent', tipPercents: [1500, 2000], tipFixedMinor: 0 };

describe('a bill', () => {
  it('takes the VAT out of prices that include it', () => {
    expect(netOf(1270, 2700)).toBe(1000);
    expect(netOf(1100, 1000)).toBe(1000);
  });

  it('adds up the lines by VAT rate, with what is still to bring', () => {
    const t = billTotals(
      [
        { priceMinor: 1270, vatRate: 2700, qty: 2, delivered: 2 },
        { priceMinor: 1050, vatRate: 500, qty: 1, delivered: 0 },
      ],
      percent,
      { percent: null, fixed: false },
    );
    expect(t).toEqual({
      subtotal: 3590,
      discount: 0,
      gross: 3590,
      net: 3000,
      vat: [
        { rate: 2700, net: 2000, vat: 540 },
        { rate: 500, net: 1000, vat: 50 },
      ],
      tip: 0,
      total: 3590,
      pending: 1,
    });
  });

  it('counts the tip on the bill before VAT, as the owner set it up', () => {
    expect(tipFor(3000, percent, { percent: 1500, fixed: false })).toBe(450);
    expect(tipFor(3000, percent, { percent: 2500, fixed: false })).toBe(0);
    expect(tipFor(3000, { ...percent, tipMode: 'off' }, { percent: 1500, fixed: false })).toBe(0);
    const fixed = { ...percent, tipMode: 'fixed' as const, tipFixedMinor: 500 };
    expect(tipFor(3000, fixed, { percent: null, fixed: true })).toBe(500);
    expect(tipFor(3000, fixed, { percent: null, fixed: false })).toBe(0);
  });

  it('makes codes without look-alike characters', () => {
    let n = 0;
    const code = newCode(12, (max) => n++ % max);
    expect(code).toMatch(BILL_CODE);
    expect(code).not.toMatch(/[01lIoO]/);
    expect(newCode(10, () => 0)).toMatch(TABLE_CODE);
  });
});

describe('a discount', () => {
  const lines = [
    { priceMinor: 1270, vatRate: 2700, qty: 2, delivered: 2 },
    { priceMinor: 1050, vatRate: 500, qty: 1, delivered: 0 },
  ];
  const none = { percent: null, fixed: false };

  it('takes a percentage off every VAT group and the VAT with it', () => {
    const t = billTotals(lines, percent, none, { percent: 1000, fixedMinor: 0 });
    expect(t.subtotal).toBe(3590);
    expect(t.discount).toBe(359);
    expect(t.gross).toBe(3231);
    expect(t.vat.map((v) => v.net + v.vat)).toEqual([2286, 945]);
    expect(t.gross).toBe(t.vat.reduce((a, v) => a + v.net + v.vat, 0));
  });

  it('shares a fixed amount by size and never loses a minor unit', () => {
    for (const fixed of [1, 7, 100, 999, 3590]) {
      const shares = discountShares([2540, 1050], { percent: null, fixedMinor: fixed });
      expect(shares.reduce((a, b) => a + b, 0)).toBe(fixed);
    }
    // More than the bill is capped at the bill.
    const t = billTotals(lines, percent, none, { percent: null, fixedMinor: 99999 });
    expect(t.gross).toBe(0);
    expect(t.discount).toBe(3590);
  });

  it('counts the tip on the net after the discount', () => {
    const t = billTotals(
      lines,
      percent,
      { percent: 1500, fixed: false },
      { percent: 5000, fixedMinor: 0 },
    );
    expect(t.tip).toBe(Math.round((t.net * 1500) / 10000));
    expect(t.total).toBe(t.gross + t.tip);
  });

  it('accepts one valid kind of discount, or none', () => {
    expect(checkDiscount({})).toEqual({ percent: null, fixedMinor: 0 });
    expect(checkDiscount({ percent: 1000 })).toEqual({ percent: 1000, fixedMinor: 0 });
    expect(checkDiscount({ fixedMinor: 500 })).toEqual({ percent: null, fixedMinor: 500 });
    expect(checkDiscount({ percent: 1000, fixedMinor: 500 })).toBeNull();
    expect(checkDiscount({ percent: 0 })).toBeNull();
    expect(checkDiscount({ percent: 10001 })).toBeNull();
    expect(checkDiscount({ fixedMinor: -5 })).toBeNull();
    expect(checkDiscount({ fixedMinor: 2.5 })).toBeNull();
  });
});
