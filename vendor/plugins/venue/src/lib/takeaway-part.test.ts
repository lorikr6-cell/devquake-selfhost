import { describe, expect, it } from 'vitest';
import { parseRemoved, pickLines, removedText } from './takeaway-part';

const items = [
  { qty: 2, name: 'Latte', note: null, priceMinor: 300 },
  { qty: 1, name: 'Cake', note: null, priceMinor: 500 },
];

describe('taking dishes off an order', () => {
  it('splits the order into what stays and what goes', () => {
    const out = pickLines(items, [{ line: 0, name: 'Latte', qty: 1 }])!;
    expect(out.kept.map((l) => [l.name, l.qty])).toEqual([
      ['Latte', 1],
      ['Cake', 1],
    ]);
    expect(out.removed.map((l) => [l.name, l.qty])).toEqual([['Latte', 1]]);
    expect(out.amountMinor).toBe(300);
    expect(out.all).toBe(false);
  });

  it('knows when nothing would be left', () => {
    const out = pickLines(items, [
      { line: 0, name: 'Latte', qty: 2 },
      { line: 1, name: 'Cake', qty: 1 },
    ])!;
    expect(out.all).toBe(true);
    expect(out.amountMinor).toBe(1100);
  });

  it('refuses picks that do not fit the order', () => {
    for (const raw of [
      [],
      null,
      [{ line: 0, name: 'Latte', qty: 3 }],
      [{ line: 0, name: 'Latte', qty: 0 }],
      [{ line: 0, name: 'Latte', qty: 1.5 }],
      [{ line: 0, name: 'Cake', qty: 1 }],
      [{ line: 2, name: 'Cake', qty: 1 }],
      [
        { line: 0, name: 'Latte', qty: 1 },
        { line: 0, name: 'Latte', qty: 1 },
      ],
    ])
      expect(pickLines(items, raw)).toBeNull();
  });

  it('reads what was taken off before', () => {
    expect(parseRemoved(null)).toEqual([]);
    expect(parseRemoved('x')).toEqual([]);
    expect(removedText(parseRemoved('[{"qty":2,"name":"Latte"}]'))).toBe('2× Latte');
  });
});
