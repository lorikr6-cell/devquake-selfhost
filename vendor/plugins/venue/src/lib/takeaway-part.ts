// Taking single dishes off a takeaway order (0.122.0): pure. The staff pick lines of the order and how many of each.

import type { KeptLine } from './takeaway';

/** What the staff send: the line's place in the order, its name (the list may have changed) and how many. */
export interface LinePick {
  line: number;
  name: string;
  qty: number;
}

/** A dish that was taken off, and why (kept with the order; the guest reads it). */
export interface RemovedLine {
  qty: number;
  name: string;
  priceMinor: number;
  reason: string;
}

export interface Picked {
  kept: KeptLine[];
  removed: KeptLine[];
  amountMinor: number;
  /** Nothing would be left: that is cancelling or refunding the whole order. */
  all: boolean;
}

/** Null when the picks do not fit the order (nothing picked, too many, or a line that is not there any more). */
export function pickLines(items: KeptLine[], raw: unknown): Picked | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > items.length) return null;
  const off = new Map<number, number>();
  for (const p of raw as Partial<LinePick>[]) {
    const line = p?.line;
    const item = typeof line === 'number' ? items[line] : undefined;
    const qty = p?.qty;
    if (!item || off.has(line!) || item.name !== p.name) return null;
    if (!Number.isInteger(qty) || qty! < 1 || qty! > item.qty) return null;
    off.set(line!, qty!);
  }
  const kept: KeptLine[] = [];
  const removed: KeptLine[] = [];
  items.forEach((item, i) => {
    const qty = off.get(i) ?? 0;
    if (qty > 0) removed.push({ ...item, qty });
    if (item.qty > qty) kept.push({ ...item, qty: item.qty - qty });
  });
  const amountMinor = removed.reduce((a, l) => a + l.priceMinor * l.qty, 0);
  return { kept, removed, amountMinor, all: kept.length === 0 };
}

export function parseRemoved(json: string | null | undefined): RemovedLine[] {
  try {
    const list = JSON.parse(json ?? '[]') as RemovedLine[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** "1× Latte, 2× Cake", for a note. */
export const removedText = (lines: { qty: number; name: string }[]) =>
  lines.map((l) => `${l.qty}× ${l.name}`).join(', ');
