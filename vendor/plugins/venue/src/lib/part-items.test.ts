import { describe, expect, it } from 'vitest';
import {
  availableQty,
  claimedOf,
  decodeSelection,
  encodeSelection,
  itemsAmount,
  parseSelection,
} from './part-items';

const lines = [
  { id: 1, priceMinor: 1000, qty: 2 },
  { id: 2, priceMinor: 3000, qty: 1 },
];

describe('parseSelection', () => {
  it('accepts a clean selection', () =>
    expect(parseSelection({ '1': 2, '2': 1 })).toEqual({ 1: 2, 2: 1 }));
  it('refuses empty, odd or oversized input', () => {
    for (const bad of [
      null,
      [],
      {},
      { a: 1 },
      { '1': 0 },
      { '1': 1.5 },
      { '1': '2' },
      { '-1': 1 },
      { '1': 1000 },
    ])
      expect(parseSelection(bad)).toBeNull();
    const many = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [String(i + 1), 1]));
    expect(parseSelection(many)).toBeNull();
  });
});

describe('encoding', () => {
  it('round-trips and sorts', () => {
    expect(encodeSelection({ 5: 1, 2: 3 })).toBe('2:3,5:1');
    expect(decodeSelection('2:3,5:1')).toEqual({ 2: 3, 5: 1 });
    expect(decodeSelection(null)).toEqual({});
    expect(decodeSelection('x:1,3:0,4:2')).toEqual({ 4: 2 });
  });
  it('adds up what several parts hold', () => {
    expect(claimedOf(['1:1', '1:1,2:1', null])).toEqual({ 1: 2, 2: 1 });
  });
});

describe('itemsAmount', () => {
  const total = 5000; // items 5000, no tip or discount
  it('is the items’ price when the bill has no tip or discount', () => {
    expect(itemsAmount({ lines, claimed: {}, selection: { 1: 1 }, total, remaining: 5000 })).toBe(
      1000,
    );
    expect(itemsAmount({ lines, claimed: {}, selection: { 1: 2 }, total, remaining: 5000 })).toBe(
      2000,
    );
  });
  it('shares a tip in proportion and rounds up', () => {
    // total 5500 = items 5000 + tip 500; the cheap item is 1000/5000 of it
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 1: 1 }, total: 5500, remaining: 5500 }),
    ).toBe(1100);
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 1: 1 }, total: 5001, remaining: 5001 }),
    ).toBe(1001);
  });
  it('shares a discount in proportion', () => {
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 2: 1 }, total: 4000, remaining: 4000 }),
    ).toBe(2400);
  });
  it('asks exactly what is left when the guest takes every free unit', () => {
    const claimed = { 1: 2 };
    expect(itemsAmount({ lines, claimed, selection: { 2: 1 }, total: 5500, remaining: 3300 })).toBe(
      3300,
    );
  });
  it('never asks more than what is unpaid', () => {
    expect(itemsAmount({ lines, claimed: {}, selection: { 2: 1 }, total, remaining: 2000 })).toBe(
      2000,
    );
  });
  it('refuses items that are not on the bill, taken, or none', () => {
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 9: 1 }, total, remaining: 5000 }),
    ).toBeNull();
    expect(
      itemsAmount({ lines, claimed: { 1: 2 }, selection: { 1: 1 }, total, remaining: 3000 }),
    ).toBeNull();
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 1: 3 }, total, remaining: 5000 }),
    ).toBeNull();
    expect(itemsAmount({ lines, claimed: {}, selection: {}, total, remaining: 5000 })).toBeNull();
    expect(
      itemsAmount({ lines, claimed: {}, selection: { 1: 1 }, total, remaining: 0 }),
    ).toBeNull();
  });
  it('counts free units', () => {
    expect(availableQty(lines[0]!, { 1: 1 })).toBe(1);
    expect(availableQty(lines[0]!, { 1: 5 })).toBe(0);
  });
  it('shares add up: two guests choosing everything pay the whole total', () => {
    const t = 5503;
    const first = itemsAmount({ lines, claimed: {}, selection: { 1: 2 }, total: t, remaining: t })!;
    const second = itemsAmount({
      lines,
      claimed: { 1: 2 },
      selection: { 2: 1 },
      total: t,
      remaining: t - first,
    })!;
    expect(first + second).toBe(t);
  });
});
