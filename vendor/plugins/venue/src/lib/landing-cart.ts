// The order a guest collects while moving between the venue page's categories (pure, tested; the browser keeps it in
// sessionStorage per table, so nothing is stored on the server until the guest sends it).

export const MAX_QTY = 10;
export const NOTE_MAX = 120;
/** At most this many different items in one order (the server's own limit). */
export const MAX_LINES = 15;

export type Cart = Record<number, { qty: number; note: string }>;

export interface CatalogItem {
  id: number;
  name: string;
  priceMinor: number;
}

/** The stored text → a cart; anything unreadable gives an empty one. Quantities are whole numbers from 1 to MAX_QTY. */
export function parseCart(raw: string | null): Cart {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') return {};
    const cart: Cart = {};
    for (const [key, v] of Object.entries(data as Record<string, unknown>)) {
      const id = Number(key);
      const o = v as { qty?: unknown; note?: unknown } | null;
      const qty = Math.floor(Number(o?.qty));
      if (!Number.isInteger(id) || id <= 0 || !(qty >= 1)) continue;
      cart[id] = {
        qty: Math.min(MAX_QTY, qty),
        note: typeof o?.note === 'string' ? o.note.slice(0, NOTE_MAX) : '',
      };
    }
    return cart;
  } catch {
    return {};
  }
}

/** A copy with one item's quantity changed by `by` (0 removes it); never above MAX_QTY. */
export function changeQty(cart: Cart, id: number, by: number): Cart {
  const qty = Math.max(0, Math.min(MAX_QTY, (cart[id]?.qty ?? 0) + by));
  if (!cart[id] && qty > 0 && Object.keys(cart).length >= MAX_LINES) return cart;
  const next = { ...cart };
  if (qty === 0) delete next[id];
  else next[id] = { qty, note: cart[id]?.note ?? '' };
  return next;
}

export function setNote(cart: Cart, id: number, note: string): Cart {
  return cart[id] ? { ...cart, [id]: { qty: cart[id].qty, note: note.slice(0, NOTE_MAX) } } : cart;
}

/** The cart's lines that are still on the menu (an item that vanished is dropped), with their price. */
export function cartLines(cart: Cart, catalog: readonly CatalogItem[]) {
  return catalog
    .filter((i) => cart[i.id])
    .map((i) => ({ ...i, qty: cart[i.id]!.qty, note: cart[i.id]!.note }));
}

export const cartCount = (lines: readonly { qty: number }[]) =>
  lines.reduce((s, l) => s + l.qty, 0);
export const cartTotal = (lines: readonly { qty: number; priceMinor: number }[]) =>
  lines.reduce((s, l) => s + l.qty * l.priceMinor, 0);

/**
 * The cart's storage key for takeaway orders of one venue (a table's code is 10 letters, so never the same). Here and
 * not in the client component: the server pages call it (0.117.0 fixed the crash that caused).
 */
export const takeawayCartKey = (slug: string) => `takeaway-${slug}`;
