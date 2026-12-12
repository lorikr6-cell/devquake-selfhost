// A guest pays for the items they chose (migration 0041, ADR 0119): the browser sends line numbers and quantities,
// the server works the amount out. Pure and tested.

/** Line id -> quantity chosen. */
export type Selection = Record<number, number>;

export const MAX_ITEM_LINES = 40;
const MAX_QTY = 999;
/** A pending part holds its items this long (the Stripe page stays usable about that long). */
export const CLAIM_MINUTES = 25;

/** The selection as the browser sent it ({ "12": 2 }), or null when it is not a clean, non-empty selection. */
export function parseSelection(raw: unknown): Selection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Selection = {};
  const entries = Object.entries(raw as Record<string, unknown>);
  if (!entries.length || entries.length > MAX_ITEM_LINES) return null;
  for (const [k, v] of entries) {
    const id = Number(k);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0 || v > MAX_QTY) return null;
    out[id] = v;
  }
  return out;
}

/** Stored form: "id:qty,id:qty" sorted by id (at most 600 characters, always for 40 lines or fewer). */
export const encodeSelection = (s: Selection): string =>
  Object.keys(s)
    .map(Number)
    .sort((a, b) => a - b)
    .map((id) => `${id}:${s[id]}`)
    .join(',');

export function decodeSelection(text: string | null | undefined): Selection {
  const out: Selection = {};
  if (!text) return out;
  for (const part of text.split(',')) {
    const [a, b] = part.split(':');
    const id = Number(a);
    const qty = Number(b);
    if (Number.isSafeInteger(id) && id > 0 && Number.isSafeInteger(qty) && qty > 0)
      out[id] = (out[id] ?? 0) + qty;
  }
  return out;
}

/** What other parts (paid, or pending and young) already hold, line by line. */
export function claimedOf(stored: Array<string | null | undefined>): Selection {
  const out: Selection = {};
  for (const text of stored)
    for (const [id, qty] of Object.entries(decodeSelection(text)))
      out[Number(id)] = (out[Number(id)] ?? 0) + qty;
  return out;
}

export interface ItemLine {
  id: number;
  priceMinor: number;
  qty: number;
}

/** How many of a line are still free to choose. */
export const availableQty = (line: ItemLine, claimed: Selection): number =>
  Math.max(0, line.qty - (claimed[line.id] ?? 0));

/**
 * The amount for a selection, in minor units, or null when it is not valid (a line that is not on the bill, more
 * than is free, or nothing). The tip and any discount are shared in proportion: the chosen items' part of the whole
 * bill's total, rounded up so that everyone's items always cover it, never more than what is still unpaid. When the
 * selection takes every free unit the guest pays exactly what is left.
 */
export function itemsAmount(input: {
  lines: ItemLine[];
  claimed: Selection;
  selection: Selection;
  total: number;
  remaining: number;
}): number | null {
  const { lines, claimed, selection, total, remaining } = input;
  const byId = new Map(lines.map((l) => [l.id, l]));
  let chosen = 0;
  let all = 0;
  let takesAll = true;
  for (const l of lines) all += l.priceMinor * l.qty;
  for (const [idText, qty] of Object.entries(selection)) {
    const line = byId.get(Number(idText));
    if (!line || qty > availableQty(line, claimed)) return null;
    chosen += line.priceMinor * qty;
  }
  if (chosen <= 0 || all <= 0 || total <= 0 || remaining <= 0) return null;
  for (const l of lines) if ((selection[l.id] ?? 0) < availableQty(l, claimed)) takesAll = false;
  if (takesAll) return remaining;
  return Math.min(Math.ceil((total * chosen) / all), remaining);
}
