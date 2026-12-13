import { describe, expect, it } from 'vitest';
import { orderNumber } from './order-number';
import { filterOrders, NO_FILTER } from './takeaway-filter';
import type { TakeawayOrder } from './takeaway-data';

describe('orderNumber', () => {
  it('is six digits, the same every time and different for another code', () => {
    const a = orderNumber('ABCDEFGH2345');
    expect(a).toMatch(/^\d{6}$/);
    expect(orderNumber('ABCDEFGH2345')).toBe(a);
    expect(orderNumber('ABCDEFGH2346')).not.toBe(a);
  });

  it('is found by the staff search, typed with or without # and spaces', () => {
    const order = {
      number: '042917',
      name: 'Ann',
      phone: '+36 1',
      lines: [],
      createdAt: '2026-12-13T10:00:00.000Z',
    } as unknown as TakeawayOrder;
    for (const q of ['042917', '#042917', '042 917', '2917'])
      expect(filterOrders([order], { ...NO_FILTER, q })).toHaveLength(1);
    expect(filterOrders([order], { ...NO_FILTER, q: '#111111' })).toHaveLength(0);
  });
});
