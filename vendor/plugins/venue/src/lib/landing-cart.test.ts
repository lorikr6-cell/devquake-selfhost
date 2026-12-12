import { describe, expect, it } from 'vitest';
import {
  MAX_LINES,
  MAX_QTY,
  cartCount,
  cartLines,
  cartTotal,
  changeQty,
  parseCart,
  setNote,
} from './landing-cart';

const catalog = [
  { id: 1, name: 'Espresso', priceMinor: 290 },
  { id: 2, name: 'Cake', priceMinor: 520 },
];

describe('the guest’s order on the venue page', () => {
  it('reads only sane stored data', () => {
    expect(parseCart(null)).toEqual({});
    expect(parseCart('nonsense')).toEqual({});
    expect(
      parseCart('{"1":{"qty":2,"note":"x"},"2":{"qty":0},"x":{"qty":1},"3":{"qty":99}}'),
    ).toEqual({
      1: { qty: 2, note: 'x' },
      3: { qty: MAX_QTY, note: '' },
    });
  });
  it('changes quantities between 0 and the limit', () => {
    let c = changeQty({}, 1, 1);
    c = changeQty(c, 1, 1);
    expect(c[1]?.qty).toBe(2);
    expect(changeQty(c, 1, -5)).toEqual({});
    expect(changeQty(changeQty({}, 1, 50), 1, 50)[1]?.qty).toBe(MAX_QTY);
  });
  it('takes at most MAX_LINES different items', () => {
    let c = {};
    for (let id = 1; id <= MAX_LINES + 3; id += 1) c = changeQty(c, id, 1);
    expect(Object.keys(c).length).toBe(MAX_LINES);
    expect(changeQty(c, 1, 1)[1]?.qty).toBe(2);
  });
  it('keeps a note only on a chosen item', () => {
    expect(setNote({}, 1, 'hi')).toEqual({});
    expect(setNote({ 1: { qty: 1, note: '' } }, 1, 'no sugar')[1]?.note).toBe('no sugar');
  });
  it('lists the lines across categories with count and total', () => {
    const lines = cartLines(
      { 1: { qty: 2, note: '' }, 2: { qty: 1, note: '' }, 9: { qty: 4, note: '' } },
      catalog,
    );
    expect(lines.map((l) => l.id)).toEqual([1, 2]);
    expect(cartCount(lines)).toBe(3);
    expect(cartTotal(lines)).toBe(2 * 290 + 520);
  });
});
