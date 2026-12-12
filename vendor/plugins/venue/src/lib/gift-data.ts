import { randomInt } from 'node:crypto';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import type { Payment } from './bill';
import { GIFT_KEEP_DAYS, makeCode } from './gift-cards';

type Db = Omit<PluginDatabase, 'transaction'>;

// Gift cards in the venue's database (migration 0026). Every function takes the venue from its
// caller and checks that what it touches belongs to it.

export interface GiftCard {
  id: number;
  code: string;
  initial: number;
  balance: number;
  soldPayment: Payment;
  soldBy: string;
  soldAt: string;
  lastUsedAt: string | null;
  voided: boolean;
}

interface Row {
  id: number;
  code: string;
  initial_minor: number | string;
  balance_minor: number | string;
  sold_payment: Payment;
  sold_by: string;
  sold_at: string | Date;
  last_used_at: string | Date | null;
  voided_at: string | Date | null;
}

const COLUMNS =
  'id, code, initial_minor, balance_minor, sold_payment, sold_by, sold_at, last_used_at, voided_at';

const iso = (v: string | Date) => new Date(v).toISOString();

const toCard = (r: Row): GiftCard => ({
  id: Number(r.id),
  code: r.code,
  initial: Number(r.initial_minor),
  balance: Number(r.balance_minor),
  soldPayment: r.sold_payment,
  soldBy: r.sold_by,
  soldAt: iso(r.sold_at),
  lastUsedAt: r.last_used_at ? iso(r.last_used_at) : null,
  voided: r.voided_at !== null,
});

/** Sells a card: a new random code, and what it took in goes into the day's drawer numbers. */
export async function sellCard(
  db: PluginDatabase,
  venueId: number,
  amount: number,
  payment: Payment,
  by: string,
  day: string,
): Promise<GiftCard | null> {
  // The code is random; a clash with an existing one (never expected) just tries again.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode((n) => randomInt(n));
    try {
      return await db.transaction(async (tx) => {
        const made = await tx.execute(
          `INSERT INTO gift_cards (venue_id, code, initial_minor, balance_minor, sold_payment, sold_by, sold_at)
           VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
          [venueId, code, amount, amount, payment, by.slice(0, 80)],
        );
        await tx.execute(
          `INSERT INTO sales_days (venue_id, day, gift_sold_cash_minor, gift_sold_card_minor, gift_sold_other_minor)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE gift_sold_cash_minor = gift_sold_cash_minor + VALUES(gift_sold_cash_minor),
             gift_sold_card_minor = gift_sold_card_minor + VALUES(gift_sold_card_minor),
             gift_sold_other_minor = gift_sold_other_minor + VALUES(gift_sold_other_minor)`,
          [
            venueId,
            day,
            payment === 'cash' ? amount : 0,
            payment === 'card' ? amount : 0,
            payment === 'other' ? amount : 0,
          ],
        );
        const [row] = await tx.query<Row>(`SELECT ${COLUMNS} FROM gift_cards WHERE id = ?`, [
          made.insertId,
        ]);
        return row ? toCard(row) : null;
      });
    } catch {
      // try another code
    }
  }
  return null;
}

/** The card with this code in this venue, or null. */
export async function cardByCode(db: Db, venueId: number, code: string): Promise<GiftCard | null> {
  const [row] = await db.query<Row>(
    `SELECT ${COLUMNS} FROM gift_cards WHERE venue_id = ? AND code = ?`,
    [venueId, code],
  );
  return row ? toCard(row) : null;
}

/** The venue's cards, newest first; `search` matches the start of a code (typed with or without a dash). */
export async function listCards(db: Db, venueId: number, search = ''): Promise<GiftCard[]> {
  const q = search.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const rows = await db.query<Row>(
    q
      ? `SELECT ${COLUMNS} FROM gift_cards WHERE venue_id = ? AND code LIKE ? ORDER BY id DESC LIMIT 200`
      : `SELECT ${COLUMNS} FROM gift_cards WHERE venue_id = ? ORDER BY id DESC LIMIT 200`,
    q ? [venueId, `${q}%`] : [venueId],
  );
  return rows.map(toCard);
}

/** What is still owed to the holders of cards: the cards with something left (not cancelled) and their total balance. */
export async function giftSummary(
  db: Db,
  venueId: number,
): Promise<{ open: number; outstanding: number }> {
  const [r] = await db.query<{ open: number | string; outstanding: number | string | null }>(
    `SELECT COUNT(*) AS open, SUM(balance_minor) AS outstanding FROM gift_cards
      WHERE venue_id = ? AND voided_at IS NULL AND balance_minor > 0`,
    [venueId],
  );
  return { open: Number(r?.open ?? 0), outstanding: Number(r?.outstanding ?? 0) };
}

/** Cancels a card: what was left is gone (the owner gives it back or not, outside the app). */
export async function voidCard(db: Db, venueId: number, id: number): Promise<boolean> {
  const done = await db.execute(
    `UPDATE gift_cards SET balance_minor = 0, voided_at = UTC_TIMESTAMP()
      WHERE id = ? AND venue_id = ? AND voided_at IS NULL`,
    [id, venueId],
  );
  return done.affectedRows === 1;
}

/** The scheduled run: cards with nothing left, unused for GIFT_KEEP_DAYS, go. Cards with a balance stay. */
export async function deleteOldCards(db: Db) {
  await db.execute(
    `DELETE FROM gift_cards WHERE balance_minor = 0
        AND COALESCE(last_used_at, voided_at, sold_at) < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 5000`,
    [GIFT_KEEP_DAYS],
  );
}
