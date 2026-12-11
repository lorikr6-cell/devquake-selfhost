import type { PluginDatabase } from '@devquake/plugin-sdk';
import { HttpError } from './http';
import {
  ORDER_KEEP_DAYS,
  ORDERS_SHOWN,
  SUPPLIER_LIMIT,
  canCancelOrder,
  canDeleteOrder,
  canEditOrder,
  canReceiveOrder,
  canSendOrder,
  receivedOrOrdered,
  suggestOrder,
  type OrderLineInput,
  type OrderStatus,
  type SupplierInput,
} from './purchasing';
import { changeStock, ingredientsOf, type Unit } from './stock';

// Suppliers and purchase orders in the venue's database (migration 0018). Every function takes the
// venue from its caller and checks that what it touches belongs to it.

type Db = Omit<PluginDatabase, 'transaction'>;

export interface Supplier extends SupplierInput {
  id: number;
  /** The ingredients this supplier delivers. */
  ingredientIds: number[];
}

export interface OrderLine {
  id: number;
  ingredientId: number | null;
  name: string;
  unit: Unit;
  qty: number;
  receivedQty: number | null;
}

export interface Order {
  id: number;
  supplierId: number | null;
  supplierName: string;
  status: OrderStatus;
  note: string | null;
  byName: string;
  createdAt: string;
  sentAt: string | null;
  receivedAt: string | null;
  lines: OrderLine[];
}

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

export async function suppliersOf(db: Db, venueId: number): Promise<Supplier[]> {
  const rows = await db.query<{
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    note: string | null;
  }>(
    'SELECT id, name, phone, email, note FROM suppliers WHERE venue_id = ? ORDER BY name LIMIT 200',
    [venueId],
  );
  const links = await db.query<{ supplier_id: number; ingredient_id: number }>(
    `SELECT l.supplier_id, l.ingredient_id FROM supplier_ingredients l
       JOIN suppliers s ON s.id = l.supplier_id WHERE s.venue_id = ?`,
    [venueId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name,
    phone: r.phone,
    email: r.email,
    note: r.note,
    ingredientIds: links
      .filter((l) => Number(l.supplier_id) === Number(r.id))
      .map((l) => Number(l.ingredient_id)),
  }));
}

export async function ordersOf(db: Db, venueId: number): Promise<Order[]> {
  const rows = await db.query<{
    id: number;
    supplier_id: number | null;
    supplier_name: string;
    status: OrderStatus;
    note: string | null;
    by_name: string;
    created_at: Date;
    sent_at: Date | null;
    received_at: Date | null;
  }>(
    `SELECT id, supplier_id, supplier_name, status, note, by_name, created_at, sent_at, received_at
       FROM purchase_orders WHERE venue_id = ? ORDER BY id DESC LIMIT ?`,
    [venueId, ORDERS_SHOWN],
  );
  if (rows.length === 0) return [];
  const lines = await db.query<{
    id: number;
    order_id: number;
    ingredient_id: number | null;
    name: string;
    unit: Unit;
    qty: string | number;
    received_qty: string | number | null;
  }>(
    `SELECT id, order_id, ingredient_id, name, unit, qty, received_qty
       FROM purchase_order_lines WHERE order_id IN (?) ORDER BY id`,
    [rows.map((r) => r.id)],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    supplierId: r.supplier_id === null ? null : Number(r.supplier_id),
    supplierName: r.supplier_name,
    status: r.status,
    note: r.note,
    byName: r.by_name,
    createdAt: iso(r.created_at)!,
    sentAt: iso(r.sent_at),
    receivedAt: iso(r.received_at),
    lines: lines
      .filter((l) => Number(l.order_id) === Number(r.id))
      .map((l) => ({
        id: Number(l.id),
        ingredientId: l.ingredient_id === null ? null : Number(l.ingredient_id),
        name: l.name,
        unit: l.unit,
        qty: Number(l.qty),
        receivedQty: l.received_qty === null ? null : Number(l.received_qty),
      })),
  }));
}

// --- suppliers ----------------------------------------------------------------------------------

/** Keeps only the ingredient ids that belong to the venue. */
async function venueIngredientIds(db: Db, venueId: number, ids: number[]): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await db.query<{ id: number }>(
    'SELECT id FROM ingredients WHERE venue_id = ? AND id IN (?)',
    [venueId, ids],
  );
  return rows.map((r) => Number(r.id));
}

async function setIngredients(db: Db, venueId: number, supplierId: number, ids: number[]) {
  const own = await venueIngredientIds(db, venueId, ids);
  // Each ingredient has one supplier: choosing it here takes it from another.
  await db.execute('DELETE FROM supplier_ingredients WHERE supplier_id = ?', [supplierId]);
  for (const id of own) {
    await db.execute(
      'INSERT INTO supplier_ingredients (ingredient_id, supplier_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE supplier_id = VALUES(supplier_id)',
      [id, supplierId],
    );
  }
}

export async function createSupplier(
  db: Db,
  venueId: number,
  input: SupplierInput,
  ingredientIds: number[],
): Promise<number> {
  const [count] = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM suppliers WHERE venue_id = ?',
    [venueId],
  );
  if (Number(count?.n ?? 0) >= SUPPLIER_LIMIT)
    throw new HttpError(409, 'supplierLimit', { max: SUPPLIER_LIMIT });
  const r = await db.execute(
    'INSERT INTO suppliers (venue_id, name, phone, email, note) VALUES (?, ?, ?, ?, ?)',
    [venueId, input.name, input.phone, input.email, input.note],
  );
  const id = Number(r.insertId);
  await setIngredients(db, venueId, id, ingredientIds);
  return id;
}

export async function updateSupplier(
  db: Db,
  venueId: number,
  id: number,
  input: SupplierInput,
  ingredientIds: number[],
): Promise<boolean> {
  const [exists] = await db.query<{ id: number }>(
    'SELECT id FROM suppliers WHERE id = ? AND venue_id = ?',
    [id, venueId],
  );
  if (!exists) return false;
  await db.execute(
    'UPDATE suppliers SET name = ?, phone = ?, email = ?, note = ? WHERE id = ? AND venue_id = ?',
    [input.name, input.phone, input.email, input.note, id, venueId],
  );
  await setIngredients(db, venueId, id, ingredientIds);
  return true;
}

export async function removeSupplier(db: Db, venueId: number, id: number): Promise<boolean> {
  const r = await db.execute('DELETE FROM suppliers WHERE id = ? AND venue_id = ?', [id, venueId]);
  return r.affectedRows === 1;
}

// --- orders -------------------------------------------------------------------------------------

async function linesFor(db: Db, venueId: number, lines: OrderLineInput[]) {
  const ingredients = await ingredientsOf(db, venueId);
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  return lines.map((l) => {
    const i = byId.get(l.ingredientId);
    if (!i) throw new HttpError(404, 'notFound');
    return { ingredient: i, qty: l.qty };
  });
}

async function insertLines(
  db: Db,
  orderId: number,
  lines: { ingredient: { id: number; name: string; unit: Unit }; qty: number }[],
) {
  for (const l of lines) {
    await db.execute(
      'INSERT INTO purchase_order_lines (order_id, ingredient_id, name, unit, qty) VALUES (?, ?, ?, ?, ?)',
      [orderId, l.ingredient.id, l.ingredient.name, l.ingredient.unit, l.qty],
    );
  }
}

/**
 * A draft order for a supplier: the given lines, or (none given) what that supplier delivers
 * that is below the chosen stock level.
 */
export async function createOrder(
  db: Db,
  venueId: number,
  supplierId: number,
  by: string,
  options: {
    lines?: OrderLineInput[];
    empty?: boolean;
    level: 'daily' | 'weekly';
    note: string | null;
  },
): Promise<number> {
  const [supplier] = await db.query<{ id: number; name: string }>(
    'SELECT id, name FROM suppliers WHERE id = ? AND venue_id = ?',
    [supplierId, venueId],
  );
  if (!supplier) throw new HttpError(404, 'notFound');
  let lines: { ingredient: { id: number; name: string; unit: Unit }; qty: number }[];
  if (options.empty) {
    lines = [];
  } else if (options.lines) {
    lines = await linesFor(db, venueId, options.lines);
  } else {
    const mine = await db.query<{ ingredient_id: number }>(
      'SELECT ingredient_id FROM supplier_ingredients WHERE supplier_id = ?',
      [supplierId],
    );
    lines = suggestOrder(
      await ingredientsOf(db, venueId),
      new Set(mine.map((m) => Number(m.ingredient_id))),
      options.level,
    );
    if (lines.length === 0) throw new HttpError(409, 'nothingToOrder');
  }
  const r = await db.execute(
    "INSERT INTO purchase_orders (venue_id, supplier_id, supplier_name, status, note, by_name) VALUES (?, ?, ?, 'draft', ?, ?)",
    [venueId, supplierId, supplier.name, options.note, by],
  );
  const id = Number(r.insertId);
  await insertLines(db, id, lines);
  return id;
}

async function statusOf(db: Db, venueId: number, id: number): Promise<OrderStatus | null> {
  const [row] = await db.query<{ status: OrderStatus }>(
    'SELECT status FROM purchase_orders WHERE id = ? AND venue_id = ?',
    [id, venueId],
  );
  return row?.status ?? null;
}

/** Changes the lines and note of a draft. */
export async function saveOrder(
  db: Db,
  venueId: number,
  id: number,
  lines: OrderLineInput[],
  note: string | null,
) {
  const status = await statusOf(db, venueId, id);
  if (!status) throw new HttpError(404, 'notFound');
  if (!canEditOrder(status)) throw new HttpError(409, 'orderState');
  const resolved = await linesFor(db, venueId, lines);
  await db.execute('UPDATE purchase_orders SET note = ? WHERE id = ? AND venue_id = ?', [
    note,
    id,
    venueId,
  ]);
  await db.execute('DELETE FROM purchase_order_lines WHERE order_id = ?', [id]);
  await insertLines(db, id, resolved);
}

/** An order with no lines can be neither sent nor received. */
async function needLines(db: Db, id: number) {
  const [row] = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM purchase_order_lines WHERE order_id = ?',
    [id],
  );
  if (!row || Number(row.n) === 0) throw new HttpError(409, 'noLines');
}

/** A draft becomes sent (the person copied or mailed it); only one request wins. */
export async function sendOrder(db: Db, venueId: number, id: number) {
  const status = await statusOf(db, venueId, id);
  if (!status) throw new HttpError(404, 'notFound');
  if (!canSendOrder(status)) throw new HttpError(409, 'orderState');
  await needLines(db, id);
  const r = await db.execute(
    "UPDATE purchase_orders SET status = 'sent', sent_at = UTC_TIMESTAMP() WHERE id = ? AND venue_id = ? AND status = 'draft'",
    [id, venueId],
  );
  if (r.affectedRows !== 1) throw new HttpError(409, 'orderState');
}

export async function cancelOrder(db: Db, venueId: number, id: number) {
  const status = await statusOf(db, venueId, id);
  if (!status) throw new HttpError(404, 'notFound');
  if (!canCancelOrder(status)) throw new HttpError(409, 'orderState');
  const r = await db.execute(
    "UPDATE purchase_orders SET status = 'cancelled' WHERE id = ? AND venue_id = ? AND status IN ('draft', 'sent')",
    [id, venueId],
  );
  if (r.affectedRows !== 1) throw new HttpError(409, 'orderState');
}

export async function deleteOrder(db: Db, venueId: number, id: number) {
  const status = await statusOf(db, venueId, id);
  if (!status) throw new HttpError(404, 'notFound');
  if (!canDeleteOrder(status)) throw new HttpError(409, 'orderState');
  await db.execute('DELETE FROM purchase_orders WHERE id = ? AND venue_id = ?', [id, venueId]);
}

/**
 * The delivery arrived: each line's received quantity (or what was ordered) goes onto the stock as
 * a delivery, in one transaction that first claims the order, so a second tap adds nothing.
 */
export async function receiveOrder(
  db: PluginDatabase,
  venueId: number,
  id: number,
  by: string,
  received: ReadonlyMap<number, number>,
) {
  await needLines(db, id);
  await db.transaction(async (tx) => {
    const claim = await tx.execute(
      "UPDATE purchase_orders SET status = 'received', received_at = UTC_TIMESTAMP() WHERE id = ? AND venue_id = ? AND status IN ('draft', 'sent')",
      [id, venueId],
    );
    if (claim.affectedRows !== 1) {
      const status = await statusOf(tx, venueId, id);
      throw new HttpError(status ? 409 : 404, status ? 'orderState' : 'notFound');
    }
    const lines = await tx.query<{
      id: number;
      ingredient_id: number | null;
      qty: string | number;
    }>('SELECT id, ingredient_id, qty FROM purchase_order_lines WHERE order_id = ?', [id]);
    for (const l of lines) {
      const qty = receivedOrOrdered({ id: Number(l.id), qty: Number(l.qty) }, received);
      await tx.execute('UPDATE purchase_order_lines SET received_qty = ? WHERE id = ?', [
        qty,
        l.id,
      ]);
      if (l.ingredient_id !== null && qty > 0)
        await changeStock(tx, venueId, Number(l.ingredient_id), 'delivery', qty, by, `order:${id}`);
    }
  });
}

/** The scheduled run: orders older than the retention period go (their lines with them). */
export async function deleteOldOrders(db: Db) {
  await db.execute(
    'DELETE FROM purchase_orders WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 500',
    [ORDER_KEEP_DAYS],
  );
}
