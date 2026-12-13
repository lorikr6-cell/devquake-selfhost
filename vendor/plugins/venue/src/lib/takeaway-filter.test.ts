import { describe, expect, it } from 'vitest';
import type { TakeawayOrder } from './takeaway-data';
import { filterOrders, isFiltering, mergeOrders, NO_FILTER } from './takeaway-filter';

const order = (id: number, o: Partial<TakeawayOrder>) =>
  ({
    id,
    name: 'Ann',
    phone: '+36 30 111 1111',
    address: null,
    note: null,
    lines: [{ name: 'Espresso', qty: 1, note: null, priceMinor: 880 }],
    createdAt: new Date(2026, 11, id, 12, 0, 30).toISOString(),
    ...o,
  }) as TakeawayOrder;
const orders = [
  order(1, { payment: 'cash' }),
  order(2, { payment: 'other', payNote: 'Donation to the school' }),
  order(3, { paid: true, payment: 'card' }),
  order(4, {}),
];
const ids = (f: Partial<typeof NO_FILTER>) =>
  filterOrders(orders, { ...NO_FILTER, ...f }).map((o) => o.id);

describe('takeaway filters', () => {
  it('finds a payment note by its words', () => {
    expect(ids({ q: 'donation' })).toEqual([2]);
    expect(ids({ q: 'espresso' })).toEqual([1, 2, 3, 4]);
  });

  it('tells the ways of paying apart, and the unpaid', () => {
    expect(ids({ pay: 'cash' })).toEqual([1]);
    expect(ids({ pay: 'other' })).toEqual([2]);
    expect(ids({ pay: 'online' })).toEqual([3]);
    expect(ids({ pay: 'card' })).toEqual([]);
    expect(ids({ pay: 'unpaid' })).toEqual([4]);
  });

  it('keeps the orders between the two times, both included', () => {
    expect(ids({ from: '2026-12-02T12:00', to: '2026-12-03T12:00' })).toEqual([2, 3]);
    expect(ids({ to: '2026-12-01T11:59' })).toEqual([]);
  });

  it('knows when a filter is on', () => {
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(isFiltering({ ...NO_FILTER, q: ' ' })).toBe(false);
    expect(isFiltering({ ...NO_FILTER, pay: 'cash' })).toBe(true);
  });

  it('takes the fresh copy of an order over the older one', () => {
    const merged = mergeOrders([orders[0]!, orders[1]!], [order(2, { payment: 'cash' })]);
    expect(merged.map((o) => [o.id, o.payment])).toEqual([
      [2, 'cash'],
      [1, 'cash'],
    ]);
  });
});
