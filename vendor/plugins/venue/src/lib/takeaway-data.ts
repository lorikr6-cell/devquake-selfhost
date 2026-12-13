import { orderNumber } from './order-number';
import { discountedTotal } from './takeaway-money';
import { refundTenders, tendersOf, type Tenders } from './tenders';
import { randomInt } from 'node:crypto';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import { newCode } from './bill';
import { applyRecipe } from './stock';
import type { Item } from './data';
import {
  KEEP_DAYS,
  NO_TAKEAWAY,
  PER_HOUR_MAX,
  PER_PHONE_WAITING,
  WAITING_MAX,
  linesFor,
  checkMinutes,
  mayMove,
  offersAny,
  type KeptLine,
  type MoneyBack,
  type Contact,
  type TakeawayKind,
  type TakeawaySettings,
  type TakeawayStatus,
} from './takeaway';
import type { OrderLine } from './guest-orders';
import { payNotes } from './pay-note-data';
import { withWanted } from './takeaway-later';
import { parseRemoved, removedText, type RemovedLine } from './takeaway-part';
import { isPaidOrder, paidOrders } from './takeaway-pay-data';

type Db = Omit<PluginDatabase, 'transaction'>;

export interface TakeawayOrder {
  id: number;
  /** The short number the guest is given (0.123.0). */
  number: string;
  code: string;
  kind: TakeawayKind;
  name: string;
  phone: string;
  address: string | null;
  note: string | null;
  lines: KeptLine[];
  totalMinor: number;
  status: TakeawayStatus;
  answeredBy: string | null;
  createdAt: string;
  /** The stations that already made their part (0.102.0). */
  made: string;
  /** When the staff said it will be ready (0.104.0), an ISO time; null when none was set. */
  etaAt: string | null;
  /** The time today the guest asked for, "HH:MM" (0.128.0); missing: as soon as possible. */
  wanted?: string;
  /** The paid bill it was recorded on (0.107.0); null: on none; undefined before the migration. */
  billId?: number | null;
  /** Paid by card when ordering (0.117.0); set in the staff's list and on the guest's page. */
  paid?: boolean;
  /** How the bill it is on was paid (null: on no bill). */
  payment?: 'cash' | 'card' | 'other' | null;
  /** For 'other': how it was paid (staff only). */
  payNote?: string | null;
  /** What is still on its bill, per way of paying (0.123.0); missing: on no bill. */
  tenders?: Tenders;
  /** The gift card it was paid with was cancelled or deleted: its part goes back in cash. */
  giftGone?: boolean;
  /** The stamp card reward on its bill, in basis points. */
  discountBp?: number;
  /** Why the venue cancelled or refunded it (0.118.0); null or missing: it did not. */
  cancelReason?: string | null;
  /** How the money went back (null: none was involved). */
  moneyBack?: MoneyBack | null;
  /** Dishes taken off it (0.122.0), with why. */
  removed?: RemovedLine[];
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
  made?: string | null;
}

const COLS =
  'id, code, kind, guest_name, phone, address, note, items, total_minor, status, answered_by, created_at';

const toOrder = (r: Row): TakeawayOrder => ({
  id: Number(r.id),
  number: orderNumber(r.code),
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
  made: r.made ?? '',
  etaAt: null,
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
  menu: Pick<Item, 'id' | 'name' | 'priceMinor' | 'station' | 'vatRate'>[],
  /** The venue asks for the payment first: the staff see the order only once it is paid. */
  payFirst = false,
): Promise<TakeawayOrder | 'busy'> {
  const [state] = await db.query<{ waiting: number; recent: number; same: number }>(
    `SELECT SUM(status = 'waiting') AS waiting,
            SUM(created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR) AS recent,
            SUM(phone = ? AND (status = 'waiting'
                OR (status = 'unpaid' AND created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR))) AS same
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
  const items: KeptLine[] = lines.map((l) => ({
    qty: l.qty,
    note: l.note,
    name: byId.get(l.itemId)?.name ?? '?',
    priceMinor: byId.get(l.itemId)?.priceMinor ?? 0,
    itemId: l.itemId,
    station: byId.get(l.itemId)?.station ?? 'none',
    vatRate: byId.get(l.itemId)?.vatRate,
  }));
  const total = items.reduce((a, i) => a + i.priceMinor * i.qty, 0);
  const code = newCode(12, randomInt);
  await db.execute(
    `INSERT INTO takeaway_orders (venue_id, code, kind, guest_name, phone, address, note, items, total_minor, ${
      payFirst ? 'status, ' : ''
    }created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${payFirst ? "'unpaid', " : ''}UTC_TIMESTAMP())`,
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
  if (!r) return null;
  const [order] = await withWanted(
    db,
    await withEta(db, [toOrder(r)], { code }),
    Number(r.venue_id),
  );
  const paid = await isPaidOrder(db, Number(r.venue_id), Number(r.id));
  const [billed] = await withCancels(
    db,
    await withBills(db, [{ ...order!, paid }], Number(r.venue_id)),
    Number(r.venue_id),
  );
  return { venueId: Number(r.venue_id), order: billed! };
}

/**
 * Fills in `etaAt` of the orders (a column of migration 0051: without it every order simply has none): the venue's
 * recent orders at once for the staff's list, or the one order a guest follows by its code.
 */
async function withEta(
  db: Db,
  orders: TakeawayOrder[],
  scope: { venueId: number } | { code: string },
): Promise<TakeawayOrder[]> {
  if (orders.length === 0) return orders;
  try {
    const rows =
      'venueId' in scope
        ? await db.query<{ code: string; eta_at: Date | string }>(
            `SELECT code, eta_at FROM takeaway_orders
              WHERE venue_id = ? AND eta_at IS NOT NULL AND created_at > UTC_TIMESTAMP() - INTERVAL 3 DAY`,
            [scope.venueId],
          )
        : await db.query<{ code: string; eta_at: Date | string }>(
            'SELECT code, eta_at FROM takeaway_orders WHERE code = ? AND eta_at IS NOT NULL',
            [scope.code],
          );
    const eta = new Map(rows.map((r) => [r.code, new Date(r.eta_at).toISOString()]));
    return orders.map((o) => ({ ...o, etaAt: eta.get(o.code) ?? null }));
  } catch {
    return orders;
  }
}

/**
 * The staff's list: open orders first (oldest first), then the finished ones of the last two days. With `history`
 * (the website's filters) every order still kept, so an older one can be found.
 */
export async function takeawayList(
  db: Db,
  venueId: number,
  history = false,
): Promise<TakeawayOrder[]> {
  try {
    const rows = await db.query<Row>(
      `SELECT ${COLS} FROM takeaway_orders
        WHERE venue_id = ? AND status <> 'unpaid' AND (status IN ('waiting', 'accepted', 'ready')
              OR created_at > UTC_TIMESTAMP() - INTERVAL ? DAY)
        ORDER BY status IN ('done', 'refused', 'cancelled'), id DESC LIMIT ?`,
      [venueId, history ? KEEP_DAYS + 1 : 2, history ? 1000 : 100],
    );
    const paid = await paidOrders(db, venueId);
    const orders = await withWanted(
      db,
      rows.map((r) => ({ ...toOrder(r), paid: paid.has(Number(r.id)) })),
      venueId,
    );
    const billed = await withBills(db, await withEta(db, orders, { venueId }), venueId);
    return await withCancels(db, billed, venueId);
  } catch {
    return [];
  }
}

/**
 * Which of the listed orders are on a bill, and how that bill was paid (a column of migration 0053: without it
 * `billId` stays undefined).
 */
async function withBills(db: Db, orders: TakeawayOrder[], venueId: number) {
  if (orders.length === 0) return orders;
  try {
    const rows = await db.query<{
      id: number | string;
      bill_id: number | string;
      payment: TakeawayOrder['payment'];
    }>(
      `SELECT o.id, o.bill_id, b.payment FROM takeaway_orders o
         LEFT JOIN bills b ON b.id = o.bill_id AND b.venue_id = o.venue_id
        WHERE o.venue_id = ? AND o.bill_id IS NOT NULL AND o.created_at > UTC_TIMESTAMP() - INTERVAL 31 DAY`,
      [venueId],
    );
    const bills = new Map(rows.map((r) => [Number(r.id), r]));
    const notes = await payNotes(db, venueId);
    const money = await tendersByOrder(db, venueId);
    return orders.map((o) => {
      const bill = bills.get(o.id);
      return {
        ...o,
        billId: bill ? Number(bill.bill_id) : null,
        payment: bill?.payment ?? null,
        payNote: (bill && notes.get(Number(bill.bill_id))) || null,
        ...(bill ? moneyOf(o, money.get(o.id)) : {}),
      };
    });
  } catch {
    return orders;
  }
}

interface MoneyRow {
  id: number | string;
  payment: 'cash' | 'card' | 'other' | null;
  gross: number | string;
  gift: number | string;
  cash: number | string;
  card: number | string;
  other: number | string;
  discount: number | string | null;
  gone: number | string;
}

/** The money on the listed orders' bills. A failure leaves the list without it. */
async function tendersByOrder(db: Db, venueId: number): Promise<Map<number, MoneyRow>> {
  try {
    const rows = await db.query<MoneyRow>(
      `SELECT o.id, b.payment, b.gross_minor AS gross, COALESCE(b.gift_minor, 0) AS gift,
              COALESCE(b.pay_cash_minor, 0) AS cash, COALESCE(b.pay_card_minor, 0) AS card,
              COALESCE(b.pay_other_minor, 0) AS other, b.discount_percent AS discount,
              (b.gift_card_id IS NULL OR g.id IS NULL OR g.voided_at IS NOT NULL) AS gone
         FROM takeaway_orders o
         JOIN bills b ON b.id = o.bill_id AND b.venue_id = o.venue_id
         LEFT JOIN gift_cards g ON g.id = b.gift_card_id AND g.venue_id = o.venue_id
        WHERE o.venue_id = ? AND o.created_at > UTC_TIMESTAMP() - INTERVAL 31 DAY`,
      [venueId],
    );
    return new Map(rows.map((r) => [Number(r.id), r]));
  } catch {
    return new Map();
  }
}

/** What is still on an order's bill after what was refunded before. */
function moneyOf(order: TakeawayOrder, row: MoneyRow | undefined) {
  if (!row) return {};
  const gross = Number(row.gross);
  const gift = Number(row.gift);
  const discountBp = Number(row.discount ?? 0);
  const paid = tendersOf({
    payment: row.payment,
    gross,
    gift,
    cash: Number(row.cash),
    card: Number(row.card),
    other: Number(row.other),
  });
  const stays = discountedTotal(order.lines, discountBp);
  return {
    tenders: refundTenders(paid, gross - stays, 0).left,
    ...(gift > 0 && Number(row.gone) ? { giftGone: true } : {}),
    ...(discountBp > 0 ? { discountBp } : {}),
  };
}

/** Which of the listed orders were cancelled or refunded (columns of migration 0057: without it none). */
async function withCancels(db: Db, orders: TakeawayOrder[], venueId: number) {
  if (orders.length === 0) return orders;
  try {
    const rows = await db.query<{ id: number | string; reason: string; back: MoneyBack | null }>(
      `SELECT id, cancel_reason AS reason, money_back AS back FROM takeaway_orders
        WHERE venue_id = ? AND (cancelled_at IS NOT NULL OR money_back IS NOT NULL)`,
      [venueId],
    );
    const found = new Map(rows.map((r) => [Number(r.id), r]));
    const taken = await db
      .query<{ id: number | string; removed: string }>(
        `SELECT id, removed_items AS removed FROM takeaway_orders
          WHERE venue_id = ? AND removed_items IS NOT NULL`,
        [venueId],
      )
      .catch(() => []);
    const removed = new Map(taken.map((r) => [Number(r.id), parseRemoved(r.removed)]));
    return orders.map((o) => {
      const c = found.get(o.id);
      const off = removed.get(o.id);
      return {
        ...o,
        ...(c ? { cancelReason: c.reason, moneyBack: c.back } : {}),
        ...(off?.length ? { removed: off } : {}),
      };
    });
  } catch {
    return orders;
  }
}

/** For apps that only know the note (waiters' phones, the owner's apps): a paid order says so there. */
export const markPaid = (
  orders: TakeawayOrder[],
  label: string,
  /** What stands before the dishes taken off. */
  takenOff = '➖',
  /** Says what was paid how, when the order's total is not what there is to hand back. */
  paidHow: (o: TakeawayOrder) => string | null = () => null,
): TakeawayOrder[] =>
  orders.map((o) => {
    const marks = [
      o.cancelReason ? `↩️ ${o.cancelReason}` : null,
      o.removed?.length
        ? `↩️ ${takenOff}: ${removedText(o.removed)} (${o.removed[o.removed.length - 1]!.reason})`
        : null,
      o.paid ? `💳 ✅ ${label}` : null,
      paidHow(o),
    ].filter(Boolean);
    if (marks.length === 0) return o;
    return {
      ...o,
      // The apps do not know "cancelled" yet: to them it reads as refused.
      status: o.status === 'cancelled' ? 'refused' : o.status,
      note: [...marks, o.note].filter(Boolean).join(' · '),
    };
  });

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
 * What the waiters' phones need for their Takeaway tab: how many orders wait, or null when there is nothing to show
 * (takeaway is switched off and no order is still open).
 */
export async function takeawayBadge(db: Db, venueId: number): Promise<number | null> {
  const on = offersAny(await takeawayOf(db, venueId));
  try {
    const [r] = await db.query<{ waiting: number | string | null; open: number | string }>(
      `SELECT SUM(status = 'waiting') AS waiting, COUNT(*) AS open
         FROM takeaway_orders WHERE venue_id = ? AND status IN ('waiting', 'accepted', 'ready')`,
      [venueId],
    );
    return on || Number(r?.open ?? 0) > 0 ? Number(r?.waiting ?? 0) : null;
  } catch {
    return null;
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
  /** When accepting: the minutes the staff gave (else the venue's usual preparation time). */
  minutes?: number,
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
  // Accepting sets the time it should be ready (tolerant: the column exists after migration 0051).
  if (to === 'accepted') {
    const wait = checkMinutes(minutes, (await takeawayOf(db, venueId)).prepMinutes);
    const plain = () =>
      db.execute(
        'UPDATE takeaway_orders SET eta_at = UTC_TIMESTAMP() + INTERVAL ? MINUTE WHERE id = ? AND venue_id = ?',
        [wait, id, venueId],
      );
    // An order for later is ready at the time asked for, or after the minutes the staff gave when that is later.
    await db
      .execute(
        `UPDATE takeaway_orders SET eta_at = GREATEST(UTC_TIMESTAMP() + INTERVAL ? MINUTE,
                COALESCE(wanted_at, UTC_TIMESTAMP())) WHERE id = ? AND venue_id = ?`,
        [wait, id, venueId],
      )
      .catch(plain)
      .catch(() => undefined);
  }
  // Accepting takes each dish's recipe off the stock, as a table order does when it is added to a bill.
  if (to === 'accepted') {
    const kept = (() => {
      try {
        return JSON.parse(row.items) as KeptLine[];
      } catch {
        return [];
      }
    })();
    for (const l of kept)
      if (l.itemId && l.itemId > 0)
        await applyRecipe(db, venueId, l.itemId, l.qty, 1, by, `takeaway:${id}`).catch(
          () => undefined,
        );
  }
  const [after] = await db.query<Row>(`SELECT ${COLS} FROM takeaway_orders WHERE id = ?`, [id]);
  const [order] = await withWanted(
    db,
    await withEta(db, [toOrder(after!)], { code: after!.code }),
    venueId,
  );
  return order!;
}

/** The scheduled run: orders (and the guests' contact in them) older than KEEP_DAYS go. */
export async function deleteOldTakeaway(db: Db) {
  await db
    .execute('DELETE FROM takeaway_orders WHERE created_at < UTC_TIMESTAMP() - INTERVAL ? DAY', [
      KEEP_DAYS,
    ])
    .catch(() => undefined);
}

export interface TakeawayTicketRow {
  id: number;
  name: string;
  kind: TakeawayKind;
  /** The time asked for, "HH:MM"; missing: as soon as possible. */
  wanted?: string;
  lines: { name: string; qty: number; note: string | null }[];
  /** When the order was accepted or placed (the ticket's age). */
  at: string;
}

/**
 * The accepted orders a station still has to make (its lines of each order, oldest first). Empty before migration 0049
 * and for orders placed before 0.102.0 (their lines carry no station).
 */
export async function takeawayForStation(
  db: Db,
  venueId: number,
  station: string,
): Promise<TakeawayTicketRow[]> {
  try {
    const rows = await db.query<Row & { made: string }>(
      `SELECT ${COLS}, made FROM takeaway_orders
        WHERE venue_id = ? AND status = 'accepted' AND NOT FIND_IN_SET(?, made)
        ORDER BY id LIMIT 100`,
      [venueId, station],
    );
    return (await withWanted(db, rows.map(toOrder), venueId))
      .map((o) => ({
        id: o.id,
        name: o.name,
        kind: o.kind,
        wanted: o.wanted,
        at: o.createdAt,
        lines: linesFor(o.lines, station).map((l) => ({ name: l.name, qty: l.qty, note: l.note })),
      }))
      .filter((t) => t.lines.length > 0);
  } catch {
    return [];
  }
}

/** A station says its part of an accepted order is made: ONE guarded UPDATE, so two taps add it once. */
export async function markTakeawayMade(db: Db, venueId: number, id: number, station: string) {
  await db.execute(
    `UPDATE takeaway_orders SET made = CONCAT_WS(',', NULLIF(made, ''), ?)
      WHERE id = ? AND venue_id = ? AND status = 'accepted' AND NOT FIND_IN_SET(?, made)`,
    [station, id, venueId, station],
  );
}
