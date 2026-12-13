// The Takeaway screen's quick filters (pure, tested): text, how it was paid and when it was ordered.

import { paidBy, type PaidBy } from './takeaway';
import type { TakeawayOrder } from './takeaway-data';

/** '' = any; 'unpaid' = no payment recorded. */
export type PayFilter = '' | PaidBy | 'unpaid';
export const PAY_FILTERS: PayFilter[] = ['', 'online', 'card', 'cash', 'other', 'unpaid'];

export interface OrderFilter {
  q: string;
  pay: PayFilter;
  /** The pickers' values (the viewer's own clock, "2026-12-13T14:00"); '' = open. */
  from: string;
  to: string;
}

export const NO_FILTER: OrderFilter = { q: '', pay: '', from: '', to: '' };

export const isFiltering = (f: OrderFilter) => !!(f.q.trim() || f.pay || f.from || f.to);

export function filterOrders(orders: TakeawayOrder[], f: OrderFilter): TakeawayOrder[] {
  const q = f.q.trim().toLowerCase();
  const from = f.from ? new Date(f.from).getTime() : NaN;
  // "To 14:00" includes the orders placed during that minute.
  const to = f.to ? new Date(f.to).getTime() + 59_999 : NaN;
  return orders.filter((o) => {
    if (f.pay && (paidBy(o) ?? 'unpaid') !== f.pay) return false;
    const at = new Date(o.createdAt).getTime();
    if (at < from || at > to) return false;
    if (!q) return true;
    // The order's number, typed as "#482913", "482 913" or a part of it.
    const digits = q.replace(/[#\s]/g, '');
    if (/^\d+$/.test(digits) && o.number?.includes(digits)) return true;
    return [o.name, o.phone, o.address, o.note, o.payNote, ...o.lines.map((l) => l.name)].some(
      (text) => text?.toLowerCase().includes(q),
    );
  });
}

/** The long list with the freshest copy of each order, newest first. */
export function mergeOrders(history: TakeawayOrder[], fresh: TakeawayOrder[]): TakeawayOrder[] {
  const byId = new Map(history.map((o) => [o.id, o]));
  for (const o of fresh) byId.set(o.id, o);
  return [...byId.values()].sort((a, b) => b.id - a.id);
}
