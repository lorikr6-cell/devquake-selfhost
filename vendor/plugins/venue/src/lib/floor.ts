import { randomInt } from 'node:crypto';
import { serialNumberOf } from './receipt';
import { keepSeller } from './seller-data';
import { savePayNote } from './pay-note-data';
import { isPaidOrder } from './takeaway-pay-data';
import { forgetGuestContact } from './takeaway-guest-contact';
import type { KeptLine, TakeawayKind } from './takeaway';
import { lineCourse, nextCourse } from './courses';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  BILL_KEEP_DAYS,
  NOTE_MAX,
  PIN_TRIES,
  PIN_WAIT_MINUTES,
  QTY_MAX,
  TABLET_SHIFT_HOURS,
  billTotals,
  netOf,
  newCode,
  NO_DISCOUNT,
  VOID_KEEP_DAYS,
  VOID_REASON_MAX,
  type Discount,
  type Payment,
  type TipChoice,
} from './bill';
import type { Station, StaffRole } from './model';
import type { Venue } from './data';
import { planSplit, remainder, type SplitChoice } from './split';
import { REFUND_MARK } from './refunds';
import { pinMatches } from './secure';
import { applyRecipe } from './stock';
import { happyOf } from './happy-data';
import { appliedAmount, cleanCode, split } from './gift-cards';
import { priceNow } from './happy-hours';
import { checkParts, type PayParts } from './pay-parts';
import { HttpError } from './http';
import { refundTenders, tendersOf } from './tenders';
import { cleanCardCode } from './loyalty';
import { cardByCode, loyaltyOf, redeemCard, stampCard } from './loyalty-data';

// Tables, bills and the staff on tablets (venue migration 0003). Every function takes the venue
// from its caller (the owner's own venue, or the venue of the tablet in use): nothing reaches
// another venue's rows.

type Db = Omit<PluginDatabase, 'transaction'>;
const code = (n: number) => newCode(n, (max) => randomInt(max));

// --- tables ------------------------------------------------------------------------------------

export interface VenueTable {
  id: number;
  name: string;
  seats: number;
  code: string;
  /** The waiter whose section it is. */
  waiterId: number | null;
  /** The open bill on it, if any. */
  bill: {
    id: number;
    code: string;
    openedAt: Date;
    openedBy: string;
    /** Who looks after this seating (assigned or handed over). */
    waiterName: string | null;
    pending: number;
    /** Made at their station and not brought yet. */
    ready: number;
    gross: number;
  } | null;
}

export async function listTables(db: Db, venueId: number): Promise<VenueTable[]> {
  const [tables, open] = await Promise.all([
    db.query<{
      id: number;
      name: string;
      seats: number;
      code: string;
      waiter_staff_id: number | null;
    }>(
      'SELECT id, name, seats, code, waiter_staff_id FROM venue_tables WHERE venue_id = ? ORDER BY sort_order, id',
      [venueId],
    ),
    db.query<{
      id: number;
      table_id: number | null;
      code: string;
      opened_at: Date;
      opened_by: string;
      waiter_name: string | null;
      pending: number | null;
      ready: number | null;
      gross: number | null;
    }>(
      `SELECT b.id, b.table_id, b.code, b.opened_at, b.opened_by, b.waiter_name,
              SUM(GREATEST(CAST(l.qty AS SIGNED) - CAST(l.delivered AS SIGNED), 0)) AS pending,
              SUM(GREATEST(CAST(LEAST(l.ready, l.qty) AS SIGNED) - CAST(l.delivered AS SIGNED), 0)) AS ready,
              SUM(l.price_minor * l.qty) AS gross
         FROM bills b LEFT JOIN bill_lines l ON l.bill_id = b.id
        WHERE b.venue_id = ? AND b.status = 'open'
        GROUP BY b.id`,
      [venueId],
    ),
  ]);
  const byTable = new Map(open.map((b) => [Number(b.table_id), b]));
  return tables.map((t) => {
    const b = byTable.get(Number(t.id));
    return {
      id: Number(t.id),
      name: t.name,
      seats: Number(t.seats),
      code: t.code,
      waiterId: t.waiter_staff_id === null ? null : Number(t.waiter_staff_id),
      bill: b
        ? {
            id: Number(b.id),
            code: b.code,
            openedAt: new Date(b.opened_at),
            openedBy: b.opened_by,
            waiterName: b.waiter_name,
            pending: Number(b.pending ?? 0),
            ready: Number(b.ready ?? 0),
            gross: Number(b.gross ?? 0),
          }
        : null,
    };
  });
}

/**
 * The floor's amounts as the bills' notes have them: a discount and a chosen tip are counted. Only the bills
 * that have one are worked out again; the rest already are the sum of their lines.
 */
export async function withBillTotals(
  db: Db,
  venue: Venue,
  tables: VenueTable[],
): Promise<VenueTable[]> {
  const changed = await db.query<{ id: number }>(
    `SELECT id FROM bills WHERE venue_id = ? AND status = 'open'
        AND (discount_percent IS NOT NULL OR discount_minor > 0 OR tip_percent IS NOT NULL OR tip_fixed = 1)`,
    [venue.id],
  );
  const totals = new Map<number, number>();
  for (const { id } of changed) {
    const bill = await billOfVenue(db as PluginDatabase, venue.id, Number(id));
    if (bill)
      totals.set(bill.id, billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total);
  }
  return tables.map((t) =>
    t.bill && totals.has(t.bill.id)
      ? { ...t, bill: { ...t.bill, gross: totals.get(t.bill.id)! } }
      : t,
  );
}

/** How long a table's last paid bill is offered to the waiters' phones, to share or print its note. */
export const LAST_PAID_HOURS = 3;

/** Each table's latest bill paid in the last hours (table id to bill id). */
export async function lastPaidByTable(db: Db, venueId: number): Promise<Map<number, number>> {
  const rows = await db.query<{ table_id: number; id: number }>(
    `SELECT table_id, MAX(id) AS id FROM bills
      WHERE venue_id = ? AND status = 'final' AND table_id IS NOT NULL
        AND finalized_at > UTC_TIMESTAMP() - INTERVAL ${LAST_PAID_HOURS} HOUR
      GROUP BY table_id`,
    [venueId],
  );
  return new Map(rows.map((r) => [Number(r.table_id), Number(r.id)]));
}

export async function addTable(db: Db, venueId: number, name: string, seats: number) {
  const [c] = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM venue_tables WHERE venue_id = ?',
    [venueId],
  );
  await db.execute(
    'INSERT INTO venue_tables (venue_id, name, seats, code, sort_order) VALUES (?, ?, ?, ?, ?)',
    [venueId, name, seats, code(10), Number(c?.n ?? 0)],
  );
}

export async function updateTable(
  db: Db,
  venueId: number,
  id: number,
  name: string,
  seats: number,
) {
  const r = await db.execute(
    'UPDATE venue_tables SET name = ?, seats = ? WHERE id = ? AND venue_id = ?',
    [name, seats, id, venueId],
  );
  return r.affectedRows === 1;
}

/** A new sticker code (a lost or copied sticker): the old one stops working. */
export async function newTableCode(db: Db, venueId: number, id: number) {
  const r = await db.execute('UPDATE venue_tables SET code = ? WHERE id = ? AND venue_id = ?', [
    code(10),
    id,
    venueId,
  ]);
  return r.affectedRows === 1;
}

export async function removeTable(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM venue_tables WHERE id = ? AND venue_id = ?', [
    id,
    venueId,
  ]);
  return r.affectedRows === 1;
}

/** The table behind a sticker code, with its venue. */
export async function tableByCode(db: Db, tableCode: string) {
  const [t] = await db.query<{ id: number; venue_id: number; name: string }>(
    'SELECT id, venue_id, name FROM venue_tables WHERE code = ?',
    [tableCode],
  );
  return t ? { id: Number(t.id), venueId: Number(t.venue_id), name: t.name } : null;
}

// --- bills -------------------------------------------------------------------------------------

export interface Line {
  id: number;
  itemId: number | null;
  name: string;
  priceMinor: number;
  vatRate: number;
  station: Station;
  qty: number;
  /** Made at the station (kitchen, bar, coffee). */
  ready: number;
  delivered: number;
  note: string | null;
  addedBy: string;
  /** 0 no course; else the course that must be sent before the stations see it (migration 0024). */
  course: number;
}

export interface Bill {
  id: number;
  venueId: number;
  tableId: number | null;
  tableName: string | null;
  code: string;
  status: 'open' | 'final';
  openedBy: string;
  waiterStaffId: number | null;
  waiterName: string | null;
  openedAt: Date;
  tip: TipChoice;
  /** Given by the owner or a manager; a percentage or a fixed amount. */
  discount: Discount;
  discountedBy: string | null;
  finalizedAt: Date | null;
  finalizedBy: string | null;
  payment: Payment | null;
  /** The highest course sent to the stations so far. */
  coursesFired: number;
  /** The serial number given when it was paid (migration 0027); null while open. */
  receiptNo: number | null;
  /** The number given when the bill was first printed unpaid (migration 0031); null if it never was. */
  prebillNo: number | null;
  /** What was paid in each method (migration 0029); null on bills paid before it. */
  pay: PayParts | null;
  /** What a gift card paid of it, and the card's code (migration 0026). */
  giftMinor: number;
  giftCode: string | null;
  /** The booking that sat at the table: its time (HH:MM) and number of guests. */
  reservation: { time: string; party: number } | null;
  lines: Line[];
}

async function billWhere(db: Db, where: string, args: unknown[]): Promise<Bill | null> {
  const [b] = await db.query<{
    id: number;
    venue_id: number;
    table_id: number | null;
    table_name: string | null;
    code: string;
    status: 'open' | 'final';
    opened_by: string;
    waiter_staff_id: number | null;
    waiter_name: string | null;
    opened_at: Date;
    tip_percent: number | null;
    tip_fixed: number;
    discount_percent: number | null;
    discount_minor: number | string;
    discounted_by: string | null;
    finalized_at: Date | null;
    finalized_by: string | null;
    payment: Payment | null;
    courses_fired: number;
    receipt_no: number | null;
    prebill_no: number | null;
    pay_cash_minor: number | string | null;
    pay_card_minor: number | string | null;
    pay_other_minor: number | string | null;
    gift_minor: number | string;
    gift_code: string | null;
    res_time: string | null;
    res_party: number | null;
  }>(
    // sql-safe: where — fixed conditions written in this file (billOfVenue, billByCode, …)
    `SELECT id, venue_id, table_id, table_name, code, status, opened_by, waiter_staff_id,
            waiter_name, opened_at, tip_percent,
            tip_fixed, discount_percent, discount_minor, discounted_by, finalized_at, finalized_by,
            payment, courses_fired, receipt_no, prebill_no, pay_cash_minor, pay_card_minor, pay_other_minor, gift_minor,
            (SELECT g.code FROM gift_cards g WHERE g.id = bills.gift_card_id) AS gift_code,
            TIME_FORMAT(res_time, '%H:%i') AS res_time, res_party
       FROM bills WHERE ${where}`,
    args,
  );
  if (!b) return null;
  const lines = await db.query<{
    id: number;
    item_id: number | null;
    name: string;
    price_minor: number | string;
    vat_rate: number;
    station: Station;
    qty: number;
    ready: number;
    delivered: number;
    note: string | null;
    added_by: string;
    course: number;
  }>(
    `SELECT id, item_id, name, price_minor, vat_rate, station, qty, ready, delivered, note, added_by, course
       FROM bill_lines WHERE bill_id = ? ORDER BY id`,
    [b.id],
  );
  return {
    id: Number(b.id),
    venueId: Number(b.venue_id),
    tableId: b.table_id === null ? null : Number(b.table_id),
    tableName: b.table_name,
    code: b.code,
    status: b.status,
    openedBy: b.opened_by,
    waiterStaffId: b.waiter_staff_id === null ? null : Number(b.waiter_staff_id),
    waiterName: b.waiter_name,
    openedAt: new Date(b.opened_at),
    tip: {
      percent: b.tip_percent === null ? null : Number(b.tip_percent),
      fixed: b.tip_fixed === 1,
    },
    discount: {
      percent: b.discount_percent === null ? null : Number(b.discount_percent),
      fixedMinor: Number(b.discount_minor),
    },
    discountedBy: b.discounted_by,
    finalizedAt: b.finalized_at ? new Date(b.finalized_at) : null,
    finalizedBy: b.finalized_by,
    payment: b.payment,
    coursesFired: Number(b.courses_fired),
    receiptNo: b.receipt_no === null ? null : Number(b.receipt_no),
    prebillNo: b.prebill_no === null ? null : Number(b.prebill_no),
    pay:
      b.pay_cash_minor === null
        ? null
        : {
            cash: Number(b.pay_cash_minor),
            card: Number(b.pay_card_minor ?? 0),
            other: Number(b.pay_other_minor ?? 0),
          },
    giftMinor: Number(b.gift_minor),
    giftCode: b.gift_code,
    reservation:
      b.res_time && b.res_party !== null ? { time: b.res_time, party: Number(b.res_party) } : null,
    lines: lines.map((l) => ({
      id: Number(l.id),
      itemId: l.item_id === null ? null : Number(l.item_id),
      name: l.name,
      priceMinor: Number(l.price_minor),
      vatRate: Number(l.vat_rate),
      station: l.station,
      qty: Number(l.qty),
      ready: Number(l.ready),
      delivered: Number(l.delivered),
      note: l.note,
      addedBy: l.added_by,
      course: Number(l.course),
    })),
  };
}

/** Of a venue (staff and owner): any of its bills by id. */
export const billOfVenue = (db: Db, venueId: number, id: number) =>
  billWhere(db, 'id = ? AND venue_id = ?', [id, venueId]);

/** For the guests: the bill behind its own code. */
export const billByCode = (db: Db, billCode: string) => billWhere(db, 'code = ?', [billCode]);

/** The open bill on a table, if any. */
export const openBillOfTable = (db: Db, venueId: number, tableId: number) =>
  billWhere(db, "venue_id = ? AND table_id = ? AND status = 'open' ORDER BY id DESC LIMIT 1", [
    venueId,
    tableId,
  ]);

/** Opens a bill on a table (or returns the one already open there), with a fresh guest code. */
export async function openBill(
  db: Db,
  venueId: number,
  tableId: number,
  by: string,
  waiter: { id: number; name: string } | null = null,
) {
  const open = await openBillOfTable(db, venueId, tableId);
  if (open) {
    // A bill without a waiter gets one as soon as someone is known.
    if (!open.waiterStaffId && waiter) {
      await db.execute(
        "UPDATE bills SET waiter_staff_id = ?, waiter_name = ? WHERE id = ? AND status = 'open'",
        [waiter.id, waiter.name, open.id],
      );
      return billOfVenue(db, venueId, open.id);
    }
    return open;
  }
  const [t] = await db.query<{ name: string }>(
    'SELECT name FROM venue_tables WHERE id = ? AND venue_id = ?',
    [tableId, venueId],
  );
  if (!t) return null;
  const r = await db.execute(
    `INSERT INTO bills (venue_id, table_id, table_name, code, opened_by, waiter_staff_id, waiter_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [venueId, tableId, t.name, code(12), by, waiter?.id ?? null, waiter?.name ?? null],
  );
  return billOfVenue(db, venueId, r.insertId);
}

/** Adds a menu item to an open bill (a snapshot of its name, price, VAT and station). */
export async function addLine(
  db: Db,
  venueId: number,
  billId: number,
  itemId: number,
  qty: number,
  note: string | null,
  by: string,
): Promise<boolean> {
  const [item] = await db.query<{
    name: string;
    price_minor: number | string;
    vat_rate: number;
    station: Station;
    course: number;
    courses_on: number;
    category_id: number;
  }>(
    `SELECT i.name, i.price_minor, i.vat_rate, i.station, i.course, i.category_id,
            (SELECT courses_on FROM venues WHERE venues.id = i.venue_id) AS courses_on
       FROM menu_items i
       JOIN bills b ON b.venue_id = i.venue_id
      WHERE i.id = ? AND i.venue_id = ? AND b.id = ? AND b.status = 'open'`,
    [itemId, venueId, billId],
  );
  if (!item) return false;
  // Happy hours: the price is fixed now, in the venue's own clock (migration 0025).
  const happy = await happyOf(db, venueId).catch(() => ({ rules: [], zone: null }));
  const price = priceNow(
    happy.rules,
    { priceMinor: Number(item.price_minor), categoryId: Number(item.category_id) },
    happy.zone,
  ).priceMinor;
  await db.execute(
    `INSERT INTO bill_lines (bill_id, item_id, name, price_minor, vat_rate, station, qty, note, added_by, course)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      billId,
      itemId,
      item.name,
      price,
      item.vat_rate,
      item.station,
      Math.min(QTY_MAX, Math.max(1, qty)),
      note ? note.slice(0, NOTE_MAX) : null,
      by,
      // Items that go to no station (nothing to make) are never held.
      item.station === 'none' ? 0 : lineCourse(Number(item.courses_on) === 1, Number(item.course)),
    ],
  );
  await applyRecipe(
    db,
    venueId,
    itemId,
    Math.min(QTY_MAX, Math.max(1, qty)),
    1,
    by,
    `bill:${billId}`,
  );
  return true;
}

/**
 * The waiter sends the next course to the stations: the lowest course that still has held lines on the open
 * bill. Guarded by the course number, so two taps send it once. Returns the course sent, or null when nothing
 * is held.
 */
export async function fireNextCourse(
  db: Db,
  venueId: number,
  billId: number,
): Promise<number | null> {
  const bill = await billWhere(db, "id = ? AND venue_id = ? AND status = 'open'", [
    billId,
    venueId,
  ]);
  if (!bill) return null;
  const next = nextCourse(bill.lines, bill.coursesFired);
  if (next === null) return null;
  const r = await db.execute(
    "UPDATE bills SET courses_fired = ? WHERE id = ? AND venue_id = ? AND status = 'open' AND courses_fired < ?",
    [next, billId, venueId, next],
  );
  return r.affectedRows === 1 ? next : null;
}

/** How many of a line were brought to the table (0 to its quantity), on an open bill. */
export async function setDelivered(db: Db, venueId: number, lineId: number, delivered: number) {
  await db.execute(
    `UPDATE bill_lines l JOIN bills b ON b.id = l.bill_id
        SET l.delivered = LEAST(GREATEST(?, 0), l.qty)
      WHERE l.id = ? AND b.venue_id = ? AND b.status = 'open'`,
    [delivered, lineId, venueId],
  );
}

/** Removes a line not yet brought (a mistake), on an open bill. */
export async function removeLine(db: Db, venueId: number, lineId: number, by = '') {
  const [line] = await db.query<{ item_id: number | null; qty: number; bill_id: number }>(
    'SELECT l.item_id, l.qty, l.bill_id FROM bill_lines l JOIN bills b ON b.id = l.bill_id WHERE l.id = ? AND b.venue_id = ?',
    [lineId, venueId],
  );
  const r = await db.execute(
    `DELETE l FROM bill_lines l JOIN bills b ON b.id = l.bill_id
      WHERE l.id = ? AND b.venue_id = ? AND b.status = 'open' AND l.delivered = 0`,
    [lineId, venueId],
  );
  // A mistake taken back: its ingredients go back into the stock.
  if (r.affectedRows === 1 && line?.item_id)
    await applyRecipe(
      db,
      venueId,
      Number(line.item_id),
      Number(line.qty),
      -1,
      by,
      `bill:${line.bill_id}`,
    );
  return r.affectedRows === 1;
}

/** The guest's (or the waiter's) tip choice on an open bill. */
export async function setTip(db: Db, billId: number, choice: TipChoice) {
  await db.execute(
    "UPDATE bills SET tip_percent = ?, tip_fixed = ? WHERE id = ? AND status = 'open'",
    [choice.percent, choice.fixed ? 1 : 0, billId],
  );
}

/**
 * A gift card pays up to `due` of a bill (migration 0026): the card is locked and its balance taken with a guarded
 * UPDATE, so two tills cannot spend it twice. Null when the code is not a card of this venue, is cancelled or has
 * nothing left. Runs inside the payment's transaction.
 */
async function takeGift(
  tx: Omit<PluginDatabase, 'transaction'>,
  venueId: number,
  giftCode: string,
  due: number,
): Promise<{ cardId: number; amount: number } | null> {
  const code = cleanCode(giftCode);
  const [card] = code
    ? await tx.query<{ id: number; balance_minor: number | string }>(
        `SELECT id, balance_minor FROM gift_cards
          WHERE venue_id = ? AND code = ? AND voided_at IS NULL FOR UPDATE`,
        [venueId, code],
      )
    : [];
  const amount = card ? appliedAmount(Number(card.balance_minor), due) : 0;
  if (!card || amount <= 0) return null;
  const used = await tx.execute(
    `UPDATE gift_cards SET balance_minor = balance_minor - ?, last_used_at = UTC_TIMESTAMP()
      WHERE id = ? AND venue_id = ? AND balance_minor >= ?`,
    [amount, card.id, venueId, amount],
  );
  if (used.affectedRows !== 1) return null;
  return { cardId: Number(card.id), amount };
}

/**
 * Finalises an open bill: its totals are fixed, the day's and the items' numbers are added up for
 * the reports (they stay after the bill is deleted), and the table is free for the next guests.
 * `day` is the venue's calendar day of the payment.
 */
export async function finalizeBill(
  db: PluginDatabase,
  venue: Venue,
  billId: number,
  payment: Payment,
  by: string,
  day: string,
  /** A gift card that pays all or part of the bill (migration 0026); what is left is paid by `payment`. */
  giftCode?: string,
  /** Paid with more than one method (migration 0029): the amounts per method, which must add up to what is left. */
  rawParts?: unknown,
  /** A loyalty card that gets a stamp for this bill (migration 0030), when the venue has loyalty on. */
  loyaltyCode?: string,
): Promise<boolean | 'giftBad' | 'partsBad' | 'loyaltyBad' | 'prepaidOver'> {
  return db.transaction(async (tx) => {
    const bill = await billWhere(tx, "id = ? AND venue_id = ? AND status = 'open' FOR UPDATE", [
      billId,
      venue.id,
    ]);
    if (!bill) return false;
    // What guests already paid online in parts (migration 0039): only the rest is paid now.
    const prepaid = await prepaidOf(tx, bill.id);
    const billTotal = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
    if (prepaid > billTotal) return 'prepaidOver';
    let gift: { cardId: number; amount: number } | undefined;
    if (giftCode) {
      const taken = await takeGift(tx, venue.id, giftCode, billTotal - prepaid);
      if (!taken) return 'giftBad';
      gift = taken;
    }
    let mixed: { parts: PayParts; main: Payment } | undefined;
    if (rawParts !== undefined) {
      mixed = checkParts(rawParts, billTotal - prepaid - (gift?.amount ?? 0)) ?? undefined;
      if (!mixed) return 'partsBad';
    }
    if (loyaltyCode) {
      const settings = await loyaltyOf(tx, venue.id);
      if (settings.on) {
        const card = cleanCardCode(loyaltyCode);
        const gross = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).gross;
        if (!card || (await stampCard(tx, venue.id, card, settings, gross, day)) === 'unknown')
          return 'loyaltyBad';
      }
    }
    await recordPayment(
      tx,
      venue,
      bill,
      mixed?.main ?? payment,
      by,
      day,
      gift,
      mixed?.parts,
      prepaid,
    );
    await freeTableOfBooking(tx, venue.id, bill.tableId, day);
    return true;
  });
}

/**
 * A handed-over takeaway or delivery order goes on a paid bill of its own (no table), so it counts like any sale: the
 * day's takings and VAT, the closing, the best sellers, and a payment note with its serial number. A ready order
 * becomes handed over at the same time. The order's row is locked and keeps the bill's number, so it goes on one bill
 * only. Stock is not touched: it was taken off when the order was accepted. Null when the order is not ready or
 * handed over, or is on a bill already.
 */
export interface TakeawayPayment {
  giftCode?: string;
  /** The amounts per method, adding up to what the gift card left. */
  parts?: unknown;
  loyaltyCode?: string;
  /** Take the stamp card's reward as a discount. */
  reward?: boolean;
}

export async function billTakeaway(
  db: PluginDatabase,
  venue: Venue,
  orderId: number,
  payment: Payment,
  by: string,
  day: string,
  /** What stands in the table's place on the bill: "Pickup" or "Delivery". */
  label: (kind: TakeawayKind) => string,
  /** For 'other': how it was paid. */
  note: string | null = null,
  /** A gift card, several methods, a stamp card and its reward, as on a table's bill (0.123.0). */
  extras: TakeawayPayment = {},
): Promise<number | null> {
  const billed = await db.transaction(async (tx) => {
    const [order] = await tx.query<{
      kind: TakeawayKind;
      status: string;
      items: string;
      bill_id: number | null;
    }>(
      `SELECT kind, status, items, bill_id FROM takeaway_orders
        WHERE id = ? AND venue_id = ? FOR UPDATE`,
      [orderId, venue.id],
    );
    if (!order || order.bill_id !== null || !['ready', 'done'].includes(order.status)) return null;
    const lines = JSON.parse(order.items) as KeptLine[];
    if (lines.length === 0) return null;
    // Orders placed before 0.107.0 carry no VAT rate: the dish's rate now, else the venue's first.
    const rates = await tx.query<{ id: number | string; vat_rate: number }>(
      'SELECT id, vat_rate FROM menu_items WHERE venue_id = ?',
      [venue.id],
    );
    const rateOf = new Map(rates.map((r) => [Number(r.id), Number(r.vat_rate)]));
    const r = await tx.execute(
      `INSERT INTO bills (venue_id, table_id, table_name, code, opened_by) VALUES (?, NULL, ?, ?, ?)`,
      [venue.id, label(order.kind).slice(0, 40), code(12), by],
    );
    const billId = r.insertId;
    for (const l of lines)
      await tx.execute(
        `INSERT INTO bill_lines (bill_id, item_id, name, price_minor, vat_rate, station, qty, ready, delivered,
                                 note, added_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          billId,
          l.itemId && rateOf.has(l.itemId) ? l.itemId : null,
          l.name,
          l.priceMinor,
          l.vatRate ?? rateOf.get(l.itemId ?? 0) ?? venue.vatRates[0] ?? 0,
          l.station ?? 'none',
          l.qty,
          l.qty,
          l.qty,
          l.note,
          by,
        ],
      );
    const bill = await billWhere(tx, 'id = ? AND venue_id = ?', [billId, venue.id]);
    // Paid by card when ordering: whatever the staff tapped, it is that card payment.
    const online = await isPaidOrder(tx, venue.id, orderId);
    // Money already paid online is all of it: a card or gift card at the handover does not apply.
    const paidWith = online ? {} : extras;
    const settings = paidWith.loyaltyCode ? await loyaltyOf(tx, venue.id) : null;
    const card = settings?.on ? cleanCardCode(paidWith.loyaltyCode!) : null;
    if (settings?.on) {
      // Anything refused here throws, so no bill is left behind and no stamps or money are taken.
      if (!card || !(await cardByCode(tx, venue.id, card))) throw new HttpError(409, 'loyaltyBad');
      if (paidWith.reward) {
        if (settings.rewardBp <= 0) throw new HttpError(409, 'rewardNoDiscount');
        if (!(await redeemCard(tx, venue.id, card, settings.stamps, day)))
          throw new HttpError(409, 'loyaltyNotReady');
        await tx.execute(
          'UPDATE bills SET discount_percent = ?, discounted_by = ? WHERE id = ? AND venue_id = ?',
          [settings.rewardBp, by, billId, venue.id],
        );
        bill!.discount = { percent: settings.rewardBp, fixedMinor: 0 };
      }
    }
    const totals = billTotals(bill!.lines, venue.tips, bill!.tip, bill!.discount);
    let gift: { cardId: number; amount: number } | undefined;
    if (paidWith.giftCode) {
      const taken = await takeGift(tx, venue.id, paidWith.giftCode, totals.total);
      if (!taken) throw new HttpError(409, 'giftBad');
      gift = taken;
    }
    let mixed: { parts: PayParts; main: Payment } | undefined;
    if (!online && paidWith.parts !== undefined) {
      mixed = checkParts(paidWith.parts, totals.total - (gift?.amount ?? 0)) ?? undefined;
      if (!mixed) throw new HttpError(409, 'partsBad');
    }
    if (settings?.on && card) await stampCard(tx, venue.id, card, settings, totals.gross, day);
    const main = online ? 'card' : (mixed?.main ?? payment);
    await recordPayment(tx, venue, bill!, main, by, day, gift, mixed?.parts);
    if (note && !online && main === 'other') await savePayNote(tx, venue.id, billId, note);
    if (online)
      await tx.execute('UPDATE bills SET online_paid = 1 WHERE id = ? AND venue_id = ?', [
        billId,
        venue.id,
      ]);
    await tx.execute(
      `UPDATE takeaway_orders SET status = 'done', bill_id = ? WHERE id = ? AND venue_id = ?`,
      [billId, orderId, venue.id],
    );
    return billId;
  });
  // Handed over: nothing more is emailed to the guest.
  if (billed !== null) await forgetGuestContact(db, venue.id, orderId);
  return billed;
}

/** What guests paid online in parts toward this open bill (migration 0039); 0 while the table is missing. */
export async function prepaidOf(tx: Db, billId: number): Promise<number> {
  try {
    const [r] = await tx.query<{ n: number | string | null }>(
      "SELECT COALESCE(SUM(amount_minor), 0) AS n FROM bill_part_pays WHERE bill_id = ? AND status = 'paid'",
      [billId],
    );
    return Number(r?.n ?? 0);
  } catch {
    return 0;
  }
}

/**
 * A guest's share was paid on Stripe (the signed webhook calls this): marks that session's part as paid, once
 * (guarded UPDATE), while the bill is open and the parts together do not go beyond its total now. The bill row is
 * locked, so two guests paying at the same moment cannot both squeeze in past the total.
 */
export async function recordPartPaid(
  db: PluginDatabase,
  venue: Venue,
  billId: number,
  sessionId: string,
  amount: number,
): Promise<'recorded' | 'billClosed' | 'over' | 'duplicate'> {
  return db.transaction(async (tx) => {
    const bill = await billWhere(tx, "id = ? AND venue_id = ? AND status = 'open' FOR UPDATE", [
      billId,
      venue.id,
    ]);
    if (!bill) return 'billClosed';
    const prepaid = await prepaidOf(tx, bill.id);
    const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
    if (prepaid + amount > total) return 'over';
    const marked = await tx.execute(
      "UPDATE bill_part_pays SET status = 'paid', paid_at = UTC_TIMESTAMP() WHERE session_id = ? AND bill_id = ? AND status = 'pending'",
      [sessionId, bill.id],
    );
    return marked.affectedRows === 1 ? 'recorded' : 'duplicate';
  });
}

/**
 * The parts paid online cover the whole bill: it is closed as paid by card (the signed webhook calls this after
 * recording a part). Closes only when the parts add up to exactly the bill's total now; a bill that changed
 * meanwhile stays open ('notYet' or 'over'), and the till or the staff sort it out.
 */
export async function closePrepaid(
  db: PluginDatabase,
  venue: Venue,
  billId: number,
  by: string,
  day: string,
): Promise<'closed' | 'notYet' | 'over' | 'gone'> {
  return db.transaction(async (tx) => {
    const bill = await billWhere(tx, "id = ? AND venue_id = ? AND status = 'open' FOR UPDATE", [
      billId,
      venue.id,
    ]);
    if (!bill) return 'gone';
    const prepaid = await prepaidOf(tx, bill.id);
    const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
    if (prepaid > total) return 'over';
    if (prepaid < total || total <= 0) return 'notYet';
    await recordPayment(tx, venue, bill, 'card', by, day, undefined, undefined, prepaid);
    await tx.execute('UPDATE bills SET online_paid = 1 WHERE id = ? AND venue_id = ?', [
      bill.id,
      venue.id,
    ]);
    await freeTableOfBooking(tx, venue.id, bill.tableId, day);
    return 'closed';
  });
}

/**
 * The number of a bill printed before it is paid: given the first time it is printed (the same number on every
 * reprint) from the venue's own series, apart from the payment notes' gapless serial. Null when the bill is
 * not open. The bill's row is locked, so two tablets printing together give one number.
 */
export async function issuePrebill(
  db: PluginDatabase,
  venueId: number,
  billId: number,
): Promise<number | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx.query<{ status: string; prebill_no: number | string | null }>(
      'SELECT status, prebill_no FROM bills WHERE id = ? AND venue_id = ? FOR UPDATE',
      [billId, venueId],
    );
    if (!row || row.status !== 'open') return null;
    if (row.prebill_no !== null) return Number(row.prebill_no);
    await tx.execute('UPDATE venues SET prebill_seq = prebill_seq + 1 WHERE id = ?', [venueId]);
    const [seq] = await tx.query<{ prebill_seq: number | string }>(
      'SELECT prebill_seq FROM venues WHERE id = ?',
      [venueId],
    );
    const no = Number(seq?.prebill_seq);
    await tx.execute('UPDATE bills SET prebill_no = ? WHERE id = ? AND venue_id = ?', [
      no,
      billId,
      venueId,
    ]);
    return no;
  });
}

/**
 * The party that sat at this table has paid: its booking is done, so the table is free for the next
 * booking right away (online booking offers its times again). Only bookings marked `seated` today.
 */
async function freeTableOfBooking(
  tx: Db,
  venueId: number,
  tableId: number | null,
  day: string,
): Promise<void> {
  if (tableId === null) return;
  await tx.execute(
    `UPDATE reservations SET status = 'done'
      WHERE venue_id = ? AND table_id = ? AND day = ? AND status = 'seated'`,
    [venueId, tableId, day],
  );
}

/** Fixes an open bill's totals and adds them to the day's numbers (inside a transaction). */
async function recordPayment(
  tx: Db,
  venue: Venue,
  bill: Bill,
  payment: Payment,
  by: string,
  day: string,
  gift?: { cardId: number; amount: number },
  parts?: PayParts,
  /** Paid online in parts before (migration 0039): money by card, taken before the rest. */
  prepaid = 0,
) {
  const t = billTotals(bill.lines, venue.tips, bill.tip, bill.discount);
  // What a gift card paid is not cash, card or other: those numbers only hold what was paid in money.
  const paid = t.total - (gift?.amount ?? 0) - prepaid;
  const base = parts ?? split(paid, payment);
  const by_method = prepaid > 0 ? { ...base, card: base.card + prepaid } : base;
  // The serial number of the payment note: one gapless counter per venue (the UPDATE locks the venue's
  // row until the transaction ends, so two tills never get the same number).
  await tx.execute('UPDATE venues SET receipt_seq = receipt_seq + 1 WHERE id = ?', [venue.id]);
  const [seq] = await tx.query<{ receipt_seq: number | string }>(
    'SELECT receipt_seq FROM venues WHERE id = ?',
    [venue.id],
  );
  // The booking that sat at the table today (time and guests only; the guest's data is not copied).
  const [booked] =
    bill.tableId === null
      ? []
      : await tx.query<{ at: string; party_size: number }>(
          `SELECT TIME_FORMAT(at_time, '%H:%i') AS at, party_size FROM reservations
            WHERE venue_id = ? AND table_id = ? AND day = ? AND status = 'seated'
            ORDER BY at_time LIMIT 1`,
          [venue.id, bill.tableId, day],
        );
  await tx.execute(
    `UPDATE bills SET status = 'final', finalized_at = UTC_TIMESTAMP(), finalized_by = ?,
            payment = ?, gross_minor = ?, tip_minor = ?, gift_minor = ?, gift_card_id = ?,
            receipt_no = ?, res_time = ?, res_party = ?,
            pay_cash_minor = ?, pay_card_minor = ?, pay_other_minor = ? WHERE id = ?`,
    [
      by,
      payment,
      t.gross,
      t.tip,
      gift?.amount ?? 0,
      gift?.cardId ?? null,
      Number(seq?.receipt_seq),
      booked?.at ?? null,
      booked ? Number(booked.party_size) : null,
      by_method.cash,
      by_method.card,
      by_method.other,
      bill.id,
    ],
  );
  if (prepaid > 0)
    await tx.execute('UPDATE bills SET prepaid_minor = ? WHERE id = ? AND venue_id = ?', [
      prepaid,
      bill.id,
      venue.id,
    ]);
  await keepSeller(tx, venue, bill.id);
  await tx.execute(
    `INSERT INTO sales_days (venue_id, day, bills, gross_minor, net_minor, tip_minor,
                             cash_minor, card_minor, other_minor, discount_minor, gift_used_minor)
     VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE bills = bills + 1, gross_minor = gross_minor + VALUES(gross_minor),
       net_minor = net_minor + VALUES(net_minor), tip_minor = tip_minor + VALUES(tip_minor),
       cash_minor = cash_minor + VALUES(cash_minor), card_minor = card_minor + VALUES(card_minor),
       other_minor = other_minor + VALUES(other_minor),
       discount_minor = discount_minor + VALUES(discount_minor),
       gift_used_minor = gift_used_minor + VALUES(gift_used_minor)`,
    [
      venue.id,
      day,
      t.gross,
      t.net,
      t.tip,
      by_method.cash,
      by_method.card,
      by_method.other,
      t.discount,
      gift?.amount ?? 0,
    ],
  );
  // The day's takings by VAT rate (the closing report; they outlive the bill like the rest).
  for (const v of t.vat) {
    await tx.execute(
      `INSERT INTO sales_vat (venue_id, day, vat_rate, gross_minor, net_minor) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE gross_minor = gross_minor + VALUES(gross_minor),
         net_minor = net_minor + VALUES(net_minor)`,
      [venue.id, day, v.rate, v.net + v.vat, v.net],
    );
  }
  for (const l of bill.lines) {
    await tx.execute(
      `INSERT INTO sales_items (venue_id, month, name, qty, gross_minor) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty), gross_minor = gross_minor + VALUES(gross_minor)`,
      [venue.id, day.slice(0, 7), l.name, l.qty, l.priceMinor * l.qty],
    );
  }
}

/**
 * Takes a paid bill's sale back off the takings, on the day of the refund (so that day's cash is right): totals,
 * VAT, best sellers, and each line listed with the reason in the closing. Returns how the bill had been paid.
 */
export async function reverseSale(
  tx: Db,
  venue: Venue,
  billId: number,
  day: string,
  reason: string,
  by: string,
  /** The order's lines before this refund and the ones that stay (none: the whole order). */
  before: KeptLine[],
  after: KeptLine[] = [],
): Promise<{ payment: Payment; grossMinor: number }> {
  const bill = await billWhere(tx, 'id = ? AND venue_id = ?', [billId, venue.id]);
  const [paid] = await tx.query<{
    payment: Payment;
    month: string;
    cash: number | string;
    card: number | string;
    other: number | string;
    gross: number | string;
    gift: number | string;
    gift_card_id: number | string | null;
  }>(
    `SELECT payment, DATE_FORMAT(finalized_at, '%Y-%m') AS month, COALESCE(pay_cash_minor, 0) AS cash,
            COALESCE(pay_card_minor, 0) AS card, COALESCE(pay_other_minor, 0) AS other,
            gross_minor AS gross, COALESCE(gift_minor, 0) AS gift, gift_card_id
       FROM bills WHERE id = ? AND venue_id = ?`,
    [billId, venue.id],
  );
  // A bill already deleted (kept six months) leaves nothing to take back.
  if (!bill || !paid) return { payment: 'other', grossMinor: 0 };
  // The bill keeps every line it was paid with; what was taken off since is not in the order any more.
  const onBill = (lines: KeptLine[]) => {
    const free = [...bill.lines];
    return lines.flatMap((k) => {
      const i = free.findIndex((l) => l.name === k.name && l.priceMinor === k.priceMinor);
      return i < 0 ? [] : [{ ...free.splice(i, 1)[0]!, qty: k.qty }];
    });
  };
  const totalsOf = (lines: KeptLine[]) =>
    billTotals(onBill(lines), venue.tips, bill.tip, bill.discount);
  // A difference of two totals, so that refunds made one after another add up to the whole to the last unit.
  const was = totalsOf(before);
  const left = totalsOf(after);
  const rates = new Map(was.vat.map((v) => [v.rate, { net: v.net, vat: v.vat }]));
  for (const v of left.vat) {
    const r = rates.get(v.rate);
    if (r) rates.set(v.rate, { net: r.net - v.net, vat: r.vat - v.vat });
  }
  const gross = was.gross - left.gross;
  const net = was.net - left.net;
  const stays = onBill(after);
  const taken = onBill(before).flatMap((l) => {
    const i = stays.findIndex((x) => x.id === l.id);
    const qty = l.qty - (i < 0 ? 0 : stays[i]!.qty);
    return qty > 0 ? [{ ...l, qty }] : [];
  });
  // The money goes back the ways it came: the gift card's part onto the card, unless that card is gone.
  const [giftCard] =
    paid.gift_card_id === null
      ? []
      : await tx.query<{ id: number | string }>(
          'SELECT id FROM gift_cards WHERE id = ? AND venue_id = ? AND voided_at IS NULL FOR UPDATE',
          [paid.gift_card_id, venue.id],
        );
  const { back } = refundTenders(
    tendersOf({
      payment: paid.payment,
      gross: Number(paid.gross),
      gift: Number(paid.gift),
      cash: Number(paid.cash),
      card: Number(paid.card),
      other: Number(paid.other),
    }),
    Number(paid.gross) - was.gross,
    gross,
    !giftCard,
  );
  if (giftCard && back.gift > 0)
    await tx.execute(
      'UPDATE gift_cards SET balance_minor = balance_minor + ? WHERE id = ? AND venue_id = ?',
      [back.gift, giftCard.id, venue.id],
    );
  await tx.execute(
    `INSERT INTO sales_days (venue_id, day, bills, gross_minor, net_minor, cash_minor, card_minor, other_minor,
                             gift_used_minor)
     VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE gross_minor = gross_minor + VALUES(gross_minor),
       net_minor = net_minor + VALUES(net_minor), cash_minor = cash_minor + VALUES(cash_minor),
       card_minor = card_minor + VALUES(card_minor), other_minor = other_minor + VALUES(other_minor),
       gift_used_minor = gift_used_minor + VALUES(gift_used_minor)`,
    [venue.id, day, -gross, -net, -back.cash, -back.card, -back.other, -back.gift],
  );
  for (const [rate, v] of rates)
    await tx.execute(
      `INSERT INTO sales_vat (venue_id, day, vat_rate, gross_minor, net_minor) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE gross_minor = gross_minor + VALUES(gross_minor),
         net_minor = net_minor + VALUES(net_minor)`,
      [venue.id, day, rate, -(v.net + v.vat), -v.net],
    );
  for (const l of taken) {
    await tx.execute(
      `UPDATE sales_items SET qty = GREATEST(CAST(qty AS SIGNED) - ?, 0), gross_minor = gross_minor - ?
        WHERE venue_id = ? AND month = ? AND name = ?`,
      [l.qty, l.priceMinor * l.qty, venue.id, paid.month, l.name],
    );
    await tx.execute(
      `INSERT INTO bill_voids (venue_id, day, table_name, name, qty, amount_minor, reason, voided_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        venue.id,
        day,
        bill.tableName,
        l.name,
        l.qty,
        l.priceMinor * l.qty,
        `${REFUND_MARK}${reason}`.slice(0, 80),
        by,
      ],
    );
  }
  return { payment: paid.payment, grossMinor: gross };
}

export type SplitResult =
  | { ok: true; paidBillId: number; billOpen: boolean }
  | {
      ok: false;
      error:
        | 'billClosed'
        | 'splitEmpty'
        | 'splitBad'
        | 'loyaltyBad'
        | 'partsBad'
        | 'giftBad'
        | 'prepaid'
        | 'loyaltyNotReady'
        | 'rewardNoDiscount'
        | 'rewardHasDiscount';
    };

/**
 * Some guests pay their part of an open bill: the chosen lines (or part of a line's quantity)
 * move to a new bill that is paid at once, and the rest stays open on the table. A percentage tip
 * goes with the part; a fixed tip stays with the rest, so it is charged once. When the choice is
 * everything, the bill is simply finalised.
 */
export async function splitAndPay(
  db: PluginDatabase,
  venue: Venue,
  billId: number,
  choices: SplitChoice[],
  payment: Payment,
  by: string,
  day: string,
  /** A loyalty card that gets a stamp for the part that is paid (migration 0030). */
  loyaltyCode?: string,
  /** The paid part is paid with more than one method (migration 0029): amounts that must add up to its total. */
  rawParts?: unknown,
  /** A gift card that pays all or part of the paid part (migration 0026); the rest is paid by `payment` or `rawParts`. */
  giftCode?: string,
  /** The loyalty card's reward is given on the paid part as the venue's percentage discount (migration 0033). */
  giveReward?: boolean,
): Promise<SplitResult> {
  // The gift card and the amounts are checked once the paid part exists (its total depends on the tip and the
  // discount); a refusal throws to undo what was moved, and is answered here.
  class Refused extends Error {
    constructor(readonly error: 'partsBad' | 'giftBad') {
      super(error);
    }
  }
  const settle = async (tx: Omit<PluginDatabase, 'transaction'>, paid: Bill) => {
    const total = billTotals(paid.lines, venue.tips, paid.tip, paid.discount).total;
    let gift: { cardId: number; amount: number } | undefined;
    if (giftCode) {
      const taken = await takeGift(tx, venue.id, giftCode, total);
      if (!taken) throw new Refused('giftBad');
      gift = taken;
    }
    let mixed: { parts: PayParts; main: Payment } | undefined;
    if (rawParts !== undefined) {
      mixed = checkParts(rawParts, total - (gift?.amount ?? 0)) ?? undefined;
      if (!mixed) throw new Refused('partsBad');
    }
    return { gift, mixed };
  };
  return db
    .transaction(async (tx): Promise<SplitResult> => {
      const bill = await billWhere(tx, "id = ? AND venue_id = ? AND status = 'open' FOR UPDATE", [
        billId,
        venue.id,
      ]);
      if (!bill) return { ok: false, error: 'billClosed' };
      // Guests already paid parts of this bill online: it is paid whole (the rest at the till), never split.
      if ((await prepaidOf(tx, bill.id)) > 0) return { ok: false, error: 'prepaid' };
      const plan = planSplit(bill.lines, choices);
      if (!plan.ok) return plan;
      // An unknown card is refused before anything is moved or paid.
      const settings = loyaltyCode ? await loyaltyOf(tx, venue.id) : null;
      const card = settings?.on && loyaltyCode ? cleanCardCode(loyaltyCode) : null;
      if (settings?.on && loyaltyCode && (!card || !(await cardByCode(tx, venue.id, card))))
        return { ok: false, error: 'loyaltyBad' };
      // The reward comes off the card and becomes the paid part's discount (a bill with a discount gets no second one).
      let rewardBp = 0;
      if (giveReward) {
        if (!settings?.on || !card) return { ok: false, error: 'loyaltyBad' };
        if (settings.rewardBp <= 0) return { ok: false, error: 'rewardNoDiscount' };
        if (bill.discount.percent !== null || bill.discount.fixedMinor > 0)
          return { ok: false, error: 'rewardHasDiscount' };
        if (!(await redeemCard(tx, venue.id, card, settings.stamps, day)))
          return { ok: false, error: 'loyaltyNotReady' };
        rewardBp = settings.rewardBp;
      }
      const stamp = async (paid: Bill) => {
        if (settings?.on && card)
          await stampCard(
            tx,
            venue.id,
            card,
            settings,
            billTotals(paid.lines, venue.tips, paid.tip, paid.discount).gross,
            day,
          );
      };
      if (plan.everything) {
        if (rewardBp > 0)
          await tx.execute(
            'UPDATE bills SET discount_percent = ?, discount_minor = 0, discounted_by = ? WHERE id = ? AND venue_id = ?',
            [rewardBp, by, bill.id, venue.id],
          );
        const whole =
          rewardBp > 0 ? ((await billWhere(tx, 'id = ? FOR UPDATE', [bill.id])) ?? bill) : bill;
        const { gift, mixed } = await settle(tx, whole);
        await stamp(whole);
        await recordPayment(tx, venue, whole, mixed?.main ?? payment, by, day, gift, mixed?.parts);
        await freeTableOfBooking(tx, venue.id, bill.tableId, day);
        return { ok: true, paidBillId: bill.id, billOpen: false };
      }
      const created = await tx.execute(
        `INSERT INTO bills (venue_id, table_id, table_name, code, opened_by, waiter_staff_id,
                          waiter_name, opened_at, tip_percent, tip_fixed, discount_percent,
                          discounted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          venue.id,
          bill.tableId,
          bill.tableName,
          code(12),
          bill.openedBy,
          bill.waiterStaffId,
          bill.waiterName,
          bill.openedAt,
          bill.tip.percent,
          rewardBp > 0 ? rewardBp : bill.discount.percent,
          rewardBp > 0 ? by : bill.discount.percent === null ? null : bill.discountedBy,
        ],
      );
      const newId = created.insertId;
      const byId = new Map(bill.lines.map((l) => [l.id, l]));
      for (const part of plan.parts) {
        const line = byId.get(part.lineId)!;
        if (part.whole) {
          await tx.execute('UPDATE bill_lines SET bill_id = ? WHERE id = ?', [newId, line.id]);
          continue;
        }
        await tx.execute(
          `INSERT INTO bill_lines (bill_id, item_id, name, price_minor, vat_rate, station, qty, ready,
                                 delivered, ready_at, note, added_by, added_at)
         SELECT ?, item_id, name, price_minor, vat_rate, station, ?, ?, ?, ready_at, note, added_by,
                added_at FROM bill_lines WHERE id = ?`,
          [newId, part.qty, part.ready, part.delivered, line.id],
        );
        const rest = remainder(line, part);
        await tx.execute('UPDATE bill_lines SET qty = ?, ready = ?, delivered = ? WHERE id = ?', [
          rest.qty,
          rest.ready,
          rest.delivered,
          line.id,
        ]);
      }
      const paid = await billWhere(tx, 'id = ? FOR UPDATE', [newId]);
      const { gift, mixed } = await settle(tx, paid!);
      await stamp(paid!);
      await recordPayment(tx, venue, paid!, mixed?.main ?? payment, by, day, gift, mixed?.parts);
      return { ok: true, paidBillId: newId, billOpen: true };
    })
    .catch((err): SplitResult => {
      if (err instanceof Refused) return { ok: false, error: err.error };
      throw err;
    });
}

/** Moves an open bill to another table of the venue that has no open bill. */
export async function moveBill(
  db: PluginDatabase,
  venueId: number,
  billId: number,
  tableId: number,
): Promise<'ok' | 'billClosed' | 'notFound' | 'tableTaken'> {
  return db.transaction(async (tx) => {
    const [t] = await tx.query<{ name: string }>(
      'SELECT name FROM venue_tables WHERE id = ? AND venue_id = ? FOR UPDATE',
      [tableId, venueId],
    );
    if (!t) return 'notFound';
    const bill = await billWhere(tx, "id = ? AND venue_id = ? AND status = 'open' FOR UPDATE", [
      billId,
      venueId,
    ]);
    if (!bill) return 'billClosed';
    if (bill.tableId === tableId) return 'ok';
    const [taken] = await tx.query<{ n: number }>(
      "SELECT COUNT(*) AS n FROM bills WHERE venue_id = ? AND table_id = ? AND status = 'open'",
      [venueId, tableId],
    );
    if (Number(taken?.n ?? 0) > 0) return 'tableTaken';
    await tx.execute('UPDATE bills SET table_id = ?, table_name = ? WHERE id = ?', [
      tableId,
      t.name,
      billId,
    ]);
    return 'ok';
  });
}

/** Sets (or clears, with NO_DISCOUNT) the discount on an open bill; who gave it is kept. */
export async function setDiscount(
  db: Db,
  venueId: number,
  billId: number,
  discount: Discount,
  by: string,
): Promise<boolean> {
  const none = discount.percent === null && discount.fixedMinor === 0;
  const r = await db.execute(
    `UPDATE bills SET discount_percent = ?, discount_minor = ?, discounted_by = ?
      WHERE id = ? AND venue_id = ? AND status = 'open'`,
    [discount.percent, discount.fixedMinor, none ? null : by, billId, venueId],
  );
  return r.affectedRows === 1;
}

/**
 * Gives a loyalty card's reward as a discount on an open bill (migration 0033): the stamps for one reward come
 * off the card and the bill gets the venue's reward percentage as its discount, in one transaction (the card is
 * taken with a guarded UPDATE, so two tablets cannot spend it twice). Refused when the reward is not a discount,
 * when the bill already has a discount (a bill has only one), or when the card is short of stamps.
 */
export async function giveLoyaltyReward(
  db: PluginDatabase,
  venueId: number,
  billId: number,
  rawCode: string,
  by: string,
  day: string,
): Promise<
  | true
  | 'billClosed'
  | 'loyaltyOff'
  | 'loyaltyBad'
  | 'loyaltyNotReady'
  | 'rewardNoDiscount'
  | 'rewardHasDiscount'
> {
  return db.transaction(async (tx) => {
    const [row] = await tx.query<{
      discount_percent: number | null;
      discount_minor: number | string;
    }>(
      "SELECT discount_percent, discount_minor FROM bills WHERE id = ? AND venue_id = ? AND status = 'open' FOR UPDATE",
      [billId, venueId],
    );
    if (!row) return 'billClosed';
    const settings = await loyaltyOf(tx, venueId);
    if (!settings.on) return 'loyaltyOff';
    if (settings.rewardBp <= 0) return 'rewardNoDiscount';
    if (row.discount_percent !== null || Number(row.discount_minor) > 0) return 'rewardHasDiscount';
    const code = cleanCardCode(rawCode);
    if (!code || !(await cardByCode(tx, venueId, code))) return 'loyaltyBad';
    if (!(await redeemCard(tx, venueId, code, settings.stamps, day))) return 'loyaltyNotReady';
    await tx.execute(
      'UPDATE bills SET discount_percent = ?, discount_minor = 0, discounted_by = ? WHERE id = ? AND venue_id = ?',
      [settings.rewardBp, by, billId, venueId],
    );
    return true;
  });
}

/**
 * Takes a line that was already brought off an open bill (a dish sent back, a mistake found late),
 * with the reason: it is recorded for the day's closing. A line not yet brought is simply
 * removed (`removeLine`). Ingredients are not put back: the dish was made.
 */
export async function voidLine(
  db: PluginDatabase,
  venueId: number,
  lineId: number,
  reason: string,
  by: string,
  day: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [l] = await tx.query<{
      name: string;
      qty: number;
      price_minor: number | string;
      table_name: string | null;
    }>(
      `SELECT l.name, l.qty, l.price_minor, b.table_name FROM bill_lines l
         JOIN bills b ON b.id = l.bill_id
        WHERE l.id = ? AND b.venue_id = ? AND b.status = 'open' AND l.delivered > 0 FOR UPDATE`,
      [lineId, venueId],
    );
    if (!l) return false;
    await tx.execute('DELETE FROM bill_lines WHERE id = ?', [lineId]);
    await tx.execute(
      `INSERT INTO bill_voids (venue_id, day, table_name, name, qty, amount_minor, reason, voided_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        venueId,
        day,
        l.table_name,
        l.name,
        Number(l.qty),
        Number(l.price_minor) * Number(l.qty),
        reason.slice(0, VOID_REASON_MAX),
        by,
      ],
    );
    return true;
  });
}

/** The venue's bills (newest first), for the owner's search: by table, code, staff or item. */
export async function searchBills(
  db: Db,
  venueId: number,
  q: string,
  limit = 50,
  /** The venue's payment note prefix: a search for a note number ("A000123" or "123") finds that bill. */
  prefix = '',
) {
  const serial =
    serialNumberOf(prefix, q) ??
    // A number with a prefix the venue used before: the digits at its end.
    (/^[A-Za-z\-/.]{1,8}\d{6,9}$/.test(q.trim())
      ? serialNumberOf('', q.replace(/^\D+/, ''))
      : null);
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await db.query<{
    id: number;
    code: string;
    status: 'open' | 'final';
    table_name: string | null;
    opened_by: string;
    opened_at: Date;
    finalized_at: Date | null;
    payment: Payment | null;
    gross_minor: number | string;
    tip_minor: number | string;
    receipt_no: number | null;
  }>(
    `SELECT b.id, b.code, b.status, b.table_name, b.opened_by, b.opened_at, b.finalized_at,
            b.payment, b.gross_minor, b.tip_minor, b.receipt_no
       FROM bills b
      WHERE b.venue_id = ? AND (? = '' OR b.table_name LIKE ? OR b.code LIKE ? OR b.opened_by LIKE ?
            OR b.finalized_by LIKE ? OR (? IS NOT NULL AND b.receipt_no = ?)
            OR EXISTS (SELECT 1 FROM bill_lines l WHERE l.bill_id = b.id AND l.name LIKE ?))
      ORDER BY b.opened_at DESC LIMIT ?`,
    [venueId, q, like, like, like, like, serial, serial, like, limit],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    code: r.code,
    status: r.status,
    tableName: r.table_name,
    openedBy: r.opened_by,
    openedAt: new Date(r.opened_at),
    finalizedAt: r.finalized_at ? new Date(r.finalized_at) : null,
    payment: r.payment,
    gross: Number(r.gross_minor),
    tip: Number(r.tip_minor),
    receiptNo: r.receipt_no === null ? null : Number(r.receipt_no),
  }));
}

/** The scheduled run: finalised bills older than BILL_KEEP_DAYS go (the numbers stay). */
export async function deleteOldBills(db: Db) {
  await db.execute(
    `DELETE FROM bills WHERE status = 'final'
        AND finalized_at < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 5000`,
    [BILL_KEEP_DAYS],
  );
  await db.execute('DELETE FROM bill_voids WHERE day < CURDATE() - INTERVAL ? DAY LIMIT 5000', [
    VOID_KEEP_DAYS,
  ]);
}

// --- the reports ---------------------------------------------------------------------------------

export async function salesDays(db: Db, venueId: number, from: string, to: string) {
  const rows = await db.query<{
    day: string;
    bills: number;
    gross_minor: number | string;
    net_minor: number | string;
    tip_minor: number | string;
    cash_minor: number | string;
    card_minor: number | string;
    other_minor: number | string;
  }>(
    `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, bills, gross_minor, net_minor, tip_minor,
            cash_minor, card_minor, other_minor
       FROM sales_days WHERE venue_id = ? AND day BETWEEN ? AND ? ORDER BY day`,
    [venueId, from, to],
  );
  return rows.map((r) => ({
    day: r.day,
    bills: Number(r.bills),
    gross: Number(r.gross_minor),
    net: Number(r.net_minor),
    tip: Number(r.tip_minor),
    cash: Number(r.cash_minor),
    card: Number(r.card_minor),
    other: Number(r.other_minor),
  }));
}

export async function topItems(db: Db, venueId: number, fromMonth: string, toMonth: string) {
  const rows = await db.query<{ name: string; qty: number | string; gross: number | string }>(
    `SELECT name, SUM(qty) AS qty, SUM(gross_minor) AS gross FROM sales_items
      WHERE venue_id = ? AND month BETWEEN ? AND ?
      GROUP BY name ORDER BY gross DESC LIMIT 100`,
    [venueId, fromMonth, toMonth],
  );
  return rows.map((r) => ({ name: r.name, qty: Number(r.qty), gross: Number(r.gross) }));
}

// --- staff on a tablet (ADR 0080) -----------------------------------------------------------------

export interface TabletStaff {
  id: number;
  name: string;
  role: StaffRole;
}

/** Who is on a tablet now (null when nobody switched in or the shift ran out). */
export async function staffOnTablet(db: Db, tabletId: number): Promise<TabletStaff | null> {
  const [r] = await db.query<{ id: number; name: string; role: StaffRole }>(
    `SELECT s.id, s.name, s.role FROM tablets t JOIN staff s ON s.id = t.staff_id
      WHERE t.id = ? AND t.revoked_at IS NULL AND s.active = 1
        AND t.staff_until > UTC_TIMESTAMP()`,
    [tabletId],
  );
  return r ? { id: Number(r.id), name: r.name, role: r.role } : null;
}

/** The staff to pick from on a tablet (names and roles only). */
export async function staffList(db: Db, venueId: number): Promise<TabletStaff[]> {
  const rows = await db.query<{ id: number; name: string; role: StaffRole }>(
    `SELECT id, name, role FROM staff
      WHERE venue_id = ? AND active = 1 AND pin_hash IS NOT NULL ORDER BY name`,
    [venueId],
  );
  return rows.map((r) => ({ id: Number(r.id), name: r.name, role: r.role }));
}

export type SwitchResult = 'ok' | 'wrong' | 'wait';

/** A staff member types their PIN on a tablet: on, or one more wrong try (then a wait). */
export async function switchStaff(
  db: Db,
  venueId: number,
  tabletId: number,
  staffId: number,
  pin: string,
): Promise<SwitchResult> {
  const [s] = await db.query<{ pin_hash: string | null; failures: number; locked: number }>(
    `SELECT pin_hash, pin_failures AS failures,
            (pin_locked_until IS NOT NULL AND pin_locked_until > UTC_TIMESTAMP()) AS locked
       FROM staff WHERE id = ? AND venue_id = ? AND active = 1`,
    [staffId, venueId],
  );
  if (!s) return 'wrong';
  if (Number(s.locked) === 1) return 'wait';
  if (!pinMatches(pin, s.pin_hash)) {
    const failures = Number(s.failures) + 1;
    await db.execute(
      `UPDATE staff SET pin_failures = ?,
              pin_locked_until = IF(? >= ?, UTC_TIMESTAMP() + INTERVAL ? MINUTE, NULL)
        WHERE id = ?`,
      [failures >= PIN_TRIES ? 0 : failures, failures, PIN_TRIES, PIN_WAIT_MINUTES, staffId],
    );
    return failures >= PIN_TRIES ? 'wait' : 'wrong';
  }
  await db.execute('UPDATE staff SET pin_failures = 0, pin_locked_until = NULL WHERE id = ?', [
    staffId,
  ]);
  await db.execute(
    `UPDATE tablets SET staff_id = ?, staff_until = UTC_TIMESTAMP() + INTERVAL ? HOUR
      WHERE id = ? AND venue_id = ?`,
    [staffId, TABLET_SHIFT_HOURS, tabletId, venueId],
  );
  return 'ok';
}

export async function leaveTablet(db: Db, tabletId: number) {
  await db.execute('UPDATE tablets SET staff_id = NULL, staff_until = NULL WHERE id = ?', [
    tabletId,
  ]);
}

export { netOf };
