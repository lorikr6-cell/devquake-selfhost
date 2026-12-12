import { randomInt } from 'node:crypto';
import type { PluginDatabase as Db } from '@devquake/plugin-sdk';
import { newCode } from './bill';
import type { Item } from './data';
import {
  KEEP_DAYS,
  NO_TAKEAWAY,
  PER_HOUR_MAX,
  PER_PHONE_WAITING,
  WAITING_MAX,
  mayMove,
  type Contact,
  type TakeawayKind,
  type TakeawaySettings,
  type TakeawayStatus,
} from './takeaway';
import type { OrderLine } from './guest-orders';

export interface TakeawayOrder {
  id: number;
  code: string;
  kind: TakeawayKind;
  name: string;
  phone: string;
  address: string | null;
  note: string | null;
  lines: { name: string; qty: number; note: string | null; priceMinor: number }[];
  totalMinor: number;
  status: TakeawayStatus;
  answeredBy: string | null;
  createdAt: string;
}

interface Row {
  id: number;
  code: string;
  kind: TakeawayKind;
  guest_name: string;
  phone: string;
  address: string | null;
  note: string | null;
  items: string;
  total_minor: number | string;
  status: TakeawayStatus;
  answered_by: string | null;
  created_at: Date | string;
}

const COLS =
  'id, code, kind, guest_name, phone, address, note, items, total_minor, status, answered_by, created_at';

const toOrder = (r: Row): TakeawayOrder => ({
  id: Number(r.id),
  code: r.code,
  kind: r.kind,
  name: r.guest_name,
  phone: r.phone,
  address: r.address,
  note: r.note,
  lines: (() => {
    try {
      return JSON.parse(r.items) as TakeawayOrder['lines'];
    } catch {
      return [];
    }
  })(),
  totalMinor: Number(r.total_minor),
  status: r.status,
  answeredBy: r.answered_by,
  createdAt: new Date(r.created_at).toISOString(),
});

/** The venue's takeaway settings; everything off before the migration (never an error, so the page keeps working). */
export async function takeawayOf(db: Db, venueId: number): Promise<TakeawaySettings> {
  try {
    const [r] = await db.query<{
      pickup_on: number;
      delivery_on: number;
      min_minor: number | string;
      prep_minutes: number;
      delivery_note: string;
    }>(
      `SELECT pickup_on, delivery_on, min_minor, prep_minutes, delivery_note
         FROM venue_takeaway WHERE venue_id = ?`,
      [venueId],
    );
    if (!r) return NO_TAKEAWAY;
    return {
      pickupOn: !!r.pickup_on,
      deliveryOn: !!r.delivery_on,
      minMinor: Number(r.min_minor),
      prepMinutes: Number(r.prep_minutes),
      deliveryNote: r.delivery_note,
    };
  } catch {
    return NO_TAKEAWAY;
  }
}

export async function saveTakeaway(db: Db, venueId: number, s: TakeawaySettings) {
  await db.execute(
    `INSERT INTO venue_takeaway (venue_id, pickup_on, delivery_on, min_minor, prep_minutes, delivery_note)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE pickup_on = VALUES(pickup_on), delivery_on = VALUES(delivery_on),
       min_minor = VALUES(min_minor), prep_minutes = VALUES(prep_minutes), delivery_note = VALUES(delivery_note)`,
    [venueId, s.pickupOn ? 1 : 0, s.deliveryOn ? 1 : 0, s.minMinor, s.prepMinutes, s.deliveryNote],
  );
}

/**
 * A guest's takeaway order, with the items' names and prices as they are now. 'busy' when the venue has too many
 * waiting or got too many in the last hour, or this phone number already has two waiting.
 */
export async function placeTakeaway(
  db: Db,
  venueId: number,
  contact: Contact,
  lines: OrderLine[],
  menu: Pick<Item, 'id' | 'name' | 'priceMinor'>[],
): Promise<TakeawayOrder | 'busy'> {
  const [state] = await db.query<{ waiting: number; recent: number; same: number }>(
    `SELECT SUM(status = 'waiting') AS waiting,
            SUM(created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR) AS recent,
            SUM(status = 'waiting' AND phone = ?) AS same
       FROM takeaway_orders WHERE venue_id = ?`,
    [contact.phone, venueId],
  );
  if (
    Number(state?.waiting ?? 0) >= WAITING_MAX ||
    Number(state?.recent ?? 0) >= PER_HOUR_MAX ||
    Number(state?.same ?? 0) >= PER_PHONE_WAITING
  )
    return 'busy';
  const byId = new Map(menu.map((i) => [i.id, i]));
  const items = lines.map((l) => ({
    qty: l.qty,
    note: l.note,
    name: byId.get(l.itemId)?.name ?? '?',
    priceMinor: byId.get(l.itemId)?.priceMinor ?? 0,
  }));
  const total = items.reduce((a, i) => a + i.priceMinor * i.qty, 0);
  const code = newCode(12, randomInt);
  await db.execute(
    `INSERT INTO takeaway_orders (venue_id, code, kind, guest_name, phone, address, note, items, total_minor, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [
      venueId,
      code,
      contact.kind,
      contact.name,
      contact.phone,
      contact.address,
      contact.note,
      JSON.stringify(items),
      total,
    ],
  );
  const [row] = await db.query<Row>(`SELECT ${COLS} FROM takeaway_orders WHERE code = ?`, [code]);
  return toOrder(row!);
}

/** What the guest sees at their link: the order by its code (the code is the key). */
export async function takeawayByCode(
  db: Db,
  code: string,
): Promise<{ venueId: number; order: TakeawayOrder } | null> {
  const [r] = await db.query<Row & { venue_id: number }>(
    `SELECT venue_id, ${COLS} FROM takeaway_orders WHERE code = ?`,
    [code],
  );
  return r ? { venueId: Number(r.venue_id), order: toOrder(r) } : null;
}

/** The staff's list: open orders first (oldest first), then the finished ones of the last two days. */
export async function takeawayList(db: Db, venueId: number): Promise<TakeawayOrder[]> {
  try {
    const rows = await db.query<Row>(
      `SELECT ${COLS} FROM takeaway_orders
        WHERE venue_id = ? AND (status IN ('waiting', 'accepted', 'ready')
              OR created_at > UTC_TIMESTAMP() - INTERVAL 2 DAY)
        ORDER BY status IN ('done', 'refused'), id DESC LIMIT 100`,
      [venueId],
    );
    return rows.map(toOrder);
  } catch {
    return [];
  }
}

/** How many orders wait for an answer (the floor's badge). */
export async function takeawayWaiting(db: Db, venueId: number): Promise<number> {
  try {
    const [r] = await db.query<{ n: number }>(
      "SELECT COUNT(*) AS n FROM takeaway_orders WHERE venue_id = ? AND status = 'waiting'",
      [venueId],
    );
    return Number(r?.n ?? 0);
  } catch {
    return 0;
  }
}

/**
 * The staff moves an order on (accept or refuse while waiting, then ready, then done). One guarded UPDATE, so two
 * staff members tapping at once move it once. Null when the order is not in the state the move needs.
 */
export async function moveTakeaway(
  db: Db,
  venueId: number,
  id: number,
  to: TakeawayStatus,
  by: string,
): Promise<TakeawayOrder | null> {
  const [row] = await db.query<Row>(
    `SELECT ${COLS} FROM takeaway_orders WHERE id = ? AND venue_id = ?`,
    [id, venueId],
  );
  if (!row || !mayMove(row.status, to)) return null;
  const done = await db.execute(
    `UPDATE takeaway_orders SET status = ?, answered_by = COALESCE(answered_by, ?), answered_at = COALESCE(answered_at, UTC_TIMESTAMP())
      WHERE id = ? AND venue_id = ? AND status = ?`,
    [to, by, id, venueId, row.status],
  );
  if (done.affectedRows !== 1) return null;
  const [after] = await db.query<Row>(`SELECT ${COLS} FROM takeaway_orders WHERE id = ?`, [id]);
  return toOrder(after!);
}

/** The scheduled run: orders (and the guests' contact in them) older than KEEP_DAYS go. */
export async function deleteOldTakeaway(db: Db) {
  await db
    .execute('DELETE FROM takeaway_orders WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY', [
      KEEP_DAYS,
    ])
    .catch(() => undefined);
}
