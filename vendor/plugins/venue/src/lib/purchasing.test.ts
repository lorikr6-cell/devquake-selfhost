import { describe, expect, it } from 'vitest';
import { HttpError } from './http';
import {
  canCancelOrder,
  canDeleteOrder,
  canEditOrder,
  canReceiveOrder,
  canSendOrder,
  idList,
  orderLinesInput,
  orderLinesText,
  receivedInput,
  receivedOrOrdered,
  suggestOrder,
  supplierInput,
} from './purchasing';
import type { Ingredient } from './stock';

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof HttpError ? e.key : 'other';
  }
  return null;
};

const ing = (id: number, stock: number, daily: number, weekly = daily * 3): Ingredient => ({
  id,
  name: `I${id}`,
  unit: 'kg',
  stock,
  dailyTarget: daily,
  weeklyTarget: weekly,
  countedAt: null,
});

describe('supplierInput', () => {
  it('needs a name and trims spaces; the rest is optional', () => {
    expect(supplierInput({ name: '  Fresh   Dairy ' })).toEqual({
      name: 'Fresh Dairy',
      phone: null,
      email: null,
      note: null,
    });
    expect(code(() => supplierInput({ name: ' ' }))).toBe('required');
    expect(code(() => supplierInput({ name: 'x'.repeat(81) }))).toBe('tooLong');
  });
  it('accepts a phone number and an email address, and refuses odd ones', () => {
    const ok = supplierInput({ name: 'A', phone: '+40 721 234 567', email: 'orders@dairy.ro' });
    expect(ok.phone).toBe('+40 721 234 567');
    expect(ok.email).toBe('orders@dairy.ro');
    expect(code(() => supplierInput({ name: 'A', phone: 'call me' }))).toBe('badPhone');
    expect(code(() => supplierInput({ name: 'A', email: 'not an email' }))).toBe('badEmail');
    expect(code(() => supplierInput({ name: 'A', email: 'a@b' }))).toBe('badEmail');
    expect(code(() => supplierInput({ name: 'A', note: 'x'.repeat(301) }))).toBe('tooLong');
  });
});

describe('idList', () => {
  it('keeps whole positive numbers once', () => {
    expect(idList([3, '4', 3, 0, -1, 1.5, 'x'])).toEqual([3, 4]);
    expect(idList('nope')).toEqual([]);
  });
});

describe('orderLinesInput', () => {
  it('reads positive quantities, once per ingredient', () => {
    expect(
      orderLinesInput([
        { ingredientId: 1, qty: '2,5' },
        { ingredientId: 1, qty: 9 },
        { ingredientId: 2, qty: 3 },
      ]),
    ).toEqual([
      { ingredientId: 1, qty: 2.5 },
      { ingredientId: 2, qty: 3 },
    ]);
  });
  it('refuses nothing, zero, bad numbers and too many lines', () => {
    expect(code(() => orderLinesInput([]))).toBe('noLines');
    expect(code(() => orderLinesInput('x'))).toBe('noLines');
    expect(code(() => orderLinesInput([{ ingredientId: 1, qty: 0 }]))).toBe('qty');
    expect(code(() => orderLinesInput([{ ingredientId: 1, qty: 'abc' }]))).toBe('qty');
    expect(code(() => orderLinesInput([{ ingredientId: 0, qty: 1 }]))).toBe('qty');
    const many = Array.from({ length: 101 }, (_, i) => ({ ingredientId: i + 1, qty: 1 }));
    expect(code(() => orderLinesInput(many))).toBe('tooManyLines');
  });
});

describe('receivedInput and receivedOrOrdered', () => {
  it('lets a line be received as 0 and falls back to what was ordered', () => {
    const got = receivedInput([
      { id: 5, qty: 0 },
      { id: 6, qty: '4' },
    ]);
    expect(receivedOrOrdered({ id: 5, qty: 10 }, got)).toBe(0);
    expect(receivedOrOrdered({ id: 6, qty: 10 }, got)).toBe(4);
    expect(receivedOrOrdered({ id: 7, qty: 10 }, got)).toBe(10);
    expect(code(() => receivedInput([{ id: 1, qty: 'x' }]))).toBe('qty');
  });
});

describe('suggestOrder', () => {
  it('lists only what this supplier delivers and what is below the level', () => {
    const list = [ing(1, 0, 5), ing(2, 10, 5), ing(3, 1, 5)];
    const s = suggestOrder(list, new Set([1, 2]), 'daily');
    expect(s.map((x) => [x.ingredient.id, x.qty])).toEqual([[1, 5]]);
  });
  it('uses the weekly level when asked', () => {
    const s = suggestOrder([ing(1, 2, 5, 20)], new Set([1]), 'weekly');
    expect(s[0]!.qty).toBe(18);
  });
});

describe('what each status allows', () => {
  it('edits and sends only a draft; receives a draft or sent order', () => {
    expect(canEditOrder('draft') && canSendOrder('draft')).toBe(true);
    expect(canEditOrder('sent') || canSendOrder('sent')).toBe(false);
    expect(canReceiveOrder('sent')).toBe(true);
    expect(canReceiveOrder('received') || canReceiveOrder('cancelled')).toBe(false);
    expect(canCancelOrder('received')).toBe(false);
    expect(canDeleteOrder('draft') && canDeleteOrder('cancelled')).toBe(true);
    expect(canDeleteOrder('sent') || canDeleteOrder('received')).toBe(false);
  });
});

describe('orderLinesText', () => {
  it('writes one line per ingredient', () => {
    expect(
      orderLinesText([
        { name: 'Milk', qty: 12, unit: 'l' },
        { name: 'Flour', qty: 2.5, unit: 'kg' },
      ]),
    ).toBe('- Milk: 12 l\n- Flour: 2.5 kg');
  });
});
