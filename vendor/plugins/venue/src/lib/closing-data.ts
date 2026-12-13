import type { PluginDatabase } from '@devquake/plugin-sdk';
import { splitVoids } from './refunds';
import { onlineOfDay } from './stripe-data';
import { cashDifference, expectedCash, type ClosingInput } from './closing';

type Db = Omit<PluginDatabase, 'transaction'>;

// The daily closing (venue migration 0013): the day's takings from sales_days and sales_vat, and
// the owner's or manager's count of the cash drawer. Everything is for one venue.

export interface DayTotals {
  bills: number;
  gross: number;
  net: number;
  tip: number;
  cash: number;
  card: number;
  other: number;
  /** Discounts given on the day's bills, VAT included. */
  discount: number;
  /** What the day's gift card sales took in (already inside cash, card and other: it is in the drawer). */
  giftSold: number;
  /** What gift cards paid of the day's bills (inside gross; not in cash, card or other). */
  giftUsed: number;
}

export interface VoidedLine {
  tableName: string | null;
  name: string;
  qty: number;
  amount: number;
  reason: string;
  by: string;
}

export interface Closing {
  day: string;
  closedBy: string;
  closedAt: Date;
  float: number;
  counted: number;
  expected: number;
  difference: number;
  gross: number;
  tip: number;
  bills: number;
  discount: number;
  voided: number;
  note: string | null;
}

export interface DayReport {
  day: string;
  totals: DayTotals;
  /** By VAT rate (basis points); empty for days before the closing report existed. */
  vat: { rate: number; gross: number; net: number; vat: number }[];
  /** Bills still open now (not part of the totals): a day should be closed without them. */
  /** Lines taken off after they were brought, with the reason. */
  voids: VoidedLine[];
  openBills: number;
  closing: Closing | null;
  /** The day's online card payments (Stripe), when asked with a time zone; already inside `totals.card`. */
  online?: { count: number; amountMinor: number; tipsMinor: number };
}

const toClosing = (r: {
  day: string;
  closed_by: string;
  closed_at: Date;
  float_minor: number | string;
  counted_cash_minor: number | string;
  expected_cash_minor: number | string;
  gross_minor: number | string;
  tip_minor: number | string;
  bills: number;
  discount_minor: number | string;
  void_minor: number | string;
  note: string | null;
}): Closing => ({
  day: r.day,
  closedBy: r.closed_by,
  closedAt: new Date(r.closed_at),
  float: Number(r.float_minor),
  counted: Number(r.counted_cash_minor),
  expected: Number(r.expected_cash_minor),
  difference: cashDifference(Number(r.counted_cash_minor), Number(r.expected_cash_minor)),
  gross: Number(r.gross_minor),
  tip: Number(r.tip_minor),
  bills: Number(r.bills),
  discount: Number(r.discount_minor),
  voided: Number(r.void_minor),
  note: r.note,
});

const CLOSING_COLUMNS = `DATE_FORMAT(day, '%Y-%m-%d') AS day, closed_by, closed_at, float_minor,
  counted_cash_minor, expected_cash_minor, gross_minor, tip_minor, bills, discount_minor, void_minor,
  note`;

export async function dayReport(
  db: Db,
  venueId: number,
  day: string,
  /** With the venue's time zone the report also carries the day's online card payments. */
  timeZone?: string,
): Promise<DayReport> {
  const online = timeZone ? await onlineOfDay(db, venueId, day, timeZone) : undefined;
  const [[t], vat, [open], [closing], voids] = await Promise.all([
    db.query<{
      bills: number;
      gross_minor: number | string;
      net_minor: number | string;
      tip_minor: number | string;
      cash_minor: number | string;
      card_minor: number | string;
      other_minor: number | string;
      discount_minor: number | string;
      gift_used_minor: number | string;
      gift_sold_cash_minor: number | string;
      gift_sold_card_minor: number | string;
      gift_sold_other_minor: number | string;
    }>(
      `SELECT bills, gross_minor, net_minor, tip_minor, cash_minor, card_minor, other_minor,
              discount_minor, gift_used_minor, gift_sold_cash_minor, gift_sold_card_minor,
              gift_sold_other_minor
         FROM sales_days WHERE venue_id = ? AND day = ?`,
      [venueId, day],
    ),
    db.query<{ vat_rate: number; gross_minor: number | string; net_minor: number | string }>(
      'SELECT vat_rate, gross_minor, net_minor FROM sales_vat WHERE venue_id = ? AND day = ? ORDER BY vat_rate DESC',
      [venueId, day],
    ),
    db.query<{ n: number }>(
      "SELECT COUNT(*) AS n FROM bills WHERE venue_id = ? AND status = 'open'",
      [venueId],
    ),
    db.query<Parameters<typeof toClosing>[0]>(
      `SELECT ${CLOSING_COLUMNS} FROM day_closings WHERE venue_id = ? AND day = ?`,
      [venueId, day],
    ),
    db.query<{
      table_name: string | null;
      name: string;
      qty: number;
      amount_minor: number | string;
      reason: string;
      voided_by: string;
    }>(
      `SELECT table_name, name, qty, amount_minor, reason, voided_by FROM bill_voids
        WHERE venue_id = ? AND day = ? ORDER BY id`,
      [venueId, day],
    ),
  ]);
  return {
    day,
    online,
    totals: {
      bills: Number(t?.bills ?? 0),
      gross: Number(t?.gross_minor ?? 0),
      net: Number(t?.net_minor ?? 0),
      tip: Number(t?.tip_minor ?? 0),
      // The drawer also holds what the day's gift card sales took in (they are not sales yet).
      cash: Number(t?.cash_minor ?? 0) + Number(t?.gift_sold_cash_minor ?? 0),
      card: Number(t?.card_minor ?? 0) + Number(t?.gift_sold_card_minor ?? 0),
      other: Number(t?.other_minor ?? 0) + Number(t?.gift_sold_other_minor ?? 0),
      discount: Number(t?.discount_minor ?? 0),
      giftSold:
        Number(t?.gift_sold_cash_minor ?? 0) +
        Number(t?.gift_sold_card_minor ?? 0) +
        Number(t?.gift_sold_other_minor ?? 0),
      giftUsed: Number(t?.gift_used_minor ?? 0),
    },
    vat: vat.map((v) => ({
      rate: Number(v.vat_rate),
      gross: Number(v.gross_minor),
      net: Number(v.net_minor),
      vat: Number(v.gross_minor) - Number(v.net_minor),
    })),
    voids: voids.map((v) => ({
      tableName: v.table_name,
      name: v.name,
      qty: Number(v.qty),
      amount: Number(v.amount_minor),
      reason: v.reason,
      by: v.voided_by,
    })),
    openBills: Number(open?.n ?? 0),
    closing: closing ? toClosing(closing) : null,
  };
}

/** Closes the day (or closes it again: the record is replaced). The expected cash is worked out here. */
export async function saveClosing(
  db: Db,
  venueId: number,
  day: string,
  by: string,
  input: ClosingInput,
): Promise<Closing> {
  const { totals, voids } = await dayReport(db, venueId, day);
  const expected = expectedCash(input.floatMinor, totals.cash);
  await db.execute(
    `INSERT INTO day_closings (venue_id, day, closed_by, float_minor, counted_cash_minor,
                               expected_cash_minor, gross_minor, tip_minor, bills, discount_minor,
                               void_minor, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE closed_by = VALUES(closed_by), closed_at = UTC_TIMESTAMP(),
       float_minor = VALUES(float_minor), counted_cash_minor = VALUES(counted_cash_minor),
       expected_cash_minor = VALUES(expected_cash_minor), gross_minor = VALUES(gross_minor),
       tip_minor = VALUES(tip_minor), bills = VALUES(bills),
       discount_minor = VALUES(discount_minor), void_minor = VALUES(void_minor),
       note = VALUES(note)`,
    [
      venueId,
      day,
      by,
      input.floatMinor,
      input.countedMinor,
      expected,
      totals.gross,
      totals.tip,
      totals.bills,
      totals.discount,
      splitVoids(voids).voided,
      input.note || null,
    ],
  );
  return (await dayReport(db, venueId, day)).closing!;
}

export async function recentClosings(db: Db, venueId: number, limit = 14): Promise<Closing[]> {
  const rows = await db.query<Parameters<typeof toClosing>[0]>(
    `SELECT ${CLOSING_COLUMNS} FROM day_closings WHERE venue_id = ? ORDER BY day DESC LIMIT ?`,
    [venueId, limit],
  );
  return rows.map(toClosing);
}
