import { HttpError } from './http';
import { toBuy, parseQty, type Ingredient, type Unit } from './stock';

// Suppliers and purchase orders (venue migration 0018): the pure parts, tested. An order is a
// draft (editable), then sent (the text was copied or mailed), then received (the delivery goes
// onto the stock) or cancelled. The database is `purchasing-data.ts`.

export const ORDER_STATUSES = ['draft', 'sent', 'received', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SUPPLIER_LIMIT = 50;
export const ORDER_LINES_MAX = 100;
/** Orders are kept this long (the scheduled run deletes older ones). */
export const ORDER_KEEP_DAYS = 730;
/** The orders listed on the page: the newest. */
export const ORDERS_SHOWN = 50;
const NAME_MAX = 80;
const NOTE_MAX = 300;

export interface SupplierInput {
  name: string;
  phone: string | null;
  email: string | null;
  note: string | null;
}

const clean = (v: unknown) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/** A supplier's fields from a request body: a name is required; phone, email and note are optional. */
export function supplierInput(body: Record<string, unknown>): SupplierInput {
  const name = clean(body.name);
  if (!name) throw new HttpError(400, 'required', { field: 'name' });
  if (name.length > NAME_MAX) throw new HttpError(400, 'tooLong', { field: 'name', max: NAME_MAX });
  const phone = clean(body.phone);
  // Digits with the usual separators, a leading + allowed.
  if (phone && !/^\+?[0-9][0-9 ()./-]{2,38}$/.test(phone)) throw new HttpError(400, 'badPhone');
  const email = clean(body.email);
  if (email && (email.length > 120 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)))
    throw new HttpError(400, 'badEmail');
  const note = clean(body.note);
  if (note.length > NOTE_MAX) throw new HttpError(400, 'tooLong', { field: 'note', max: NOTE_MAX });
  return { name, phone: phone || null, email: email || null, note: note || null };
}

/** The ingredient ids of a request (whole numbers, once each). */
export function idList(raw: unknown, max = 500): number[] {
  if (!Array.isArray(raw)) return [];
  const ids = raw.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  return [...new Set(ids)].slice(0, max);
}

export interface OrderLineInput {
  ingredientId: number;
  qty: number;
}

/** The lines of an order from a request: a positive quantity per ingredient, once each. */
export function orderLinesInput(raw: unknown): OrderLineInput[] {
  if (!Array.isArray(raw)) throw new HttpError(400, 'noLines');
  const seen = new Set<number>();
  const out: OrderLineInput[] = [];
  for (const l of raw as Record<string, unknown>[]) {
    const ingredientId = Number(l?.ingredientId);
    const qty = parseQty(l?.qty);
    if (!Number.isSafeInteger(ingredientId) || ingredientId <= 0 || qty === null || qty <= 0)
      throw new HttpError(400, 'qty');
    if (seen.has(ingredientId)) continue;
    seen.add(ingredientId);
    out.push({ ingredientId, qty });
  }
  if (out.length === 0) throw new HttpError(400, 'noLines');
  if (out.length > ORDER_LINES_MAX)
    throw new HttpError(400, 'tooManyLines', { max: ORDER_LINES_MAX });
  return out;
}

/** What was received per line: a quantity from 0 (nothing came) up, once per line. */
export function receivedInput(raw: unknown): Map<number, number> {
  const out = new Map<number, number>();
  if (!Array.isArray(raw)) return out;
  for (const l of raw as Record<string, unknown>[]) {
    const id = Number(l?.id);
    const qty = parseQty(l?.qty);
    if (!Number.isSafeInteger(id) || id <= 0 || qty === null) throw new HttpError(400, 'qty');
    out.set(id, qty);
  }
  return out;
}

/** What to order from a supplier to reach a level: the ingredients the supplier delivers that are below it. */
export function suggestOrder(
  ingredients: Ingredient[],
  supplierIngredientIds: ReadonlySet<number>,
  level: 'daily' | 'weekly',
): { ingredient: Ingredient; qty: number }[] {
  return toBuy(
    ingredients.filter((i) => supplierIngredientIds.has(i.id)),
    level,
  );
}

/** What each status allows. */
export const canEditOrder = (s: OrderStatus) => s === 'draft';
export const canSendOrder = (s: OrderStatus) => s === 'draft';
export const canReceiveOrder = (s: OrderStatus) => s === 'draft' || s === 'sent';
export const canCancelOrder = (s: OrderStatus) => s === 'draft' || s === 'sent';
export const canDeleteOrder = (s: OrderStatus) => s === 'draft' || s === 'cancelled';

/**
 * The quantity to put on the stock for a line: what was received, or (not typed) what was
 * ordered. The unit is the line's own.
 */
export function receivedOrOrdered(
  line: { id: number; qty: number },
  received: ReadonlyMap<number, number>,
): number {
  return received.has(line.id) ? received.get(line.id)! : line.qty;
}

/** "- Milk: 12 l" per line, for the message to the supplier. */
export function orderLinesText(lines: { name: string; qty: number; unit: Unit }[]): string {
  return lines.map((l) => `- ${l.name}: ${Math.round(l.qty * 1000) / 1000} ${l.unit}`).join('\n');
}
