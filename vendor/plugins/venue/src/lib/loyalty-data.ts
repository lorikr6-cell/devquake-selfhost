import { randomInt } from 'node:crypto';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  LOYALTY_KEEP_DAYS,
  NO_LOYALTY,
  earnsStamp,
  makeCardCode,
  statusOf,
  type CardStatus,
  type LoyaltySettings,
} from './loyalty';

type Db = Omit<PluginDatabase, 'transaction'>;

// Loyalty stamp cards in the venue's database (migration 0030). Every function takes the venue from its
// caller and checks that what it touches belongs to it. A card holds no guest data.

export interface LoyaltyCard {
  id: number;
  code: string;
  stamps: number;
  rewardsGiven: number;
  createdBy: string;
  createdAt: string;
  lastStampAt: string | null;
}

interface Row {
  id: number;
  code: string;
  stamps: number | string;
  rewards_given: number | string;
  created_by: string;
  created_at: string | Date;
  last_stamp_at: string | Date | null;
}

const COLUMNS = 'id, code, stamps, rewards_given, created_by, created_at, last_stamp_at';
const iso = (v: string | Date) => new Date(v).toISOString();

const toCard = (r: Row): LoyaltyCard => ({
  id: Number(r.id),
  code: r.code,
  stamps: Number(r.stamps),
  rewardsGiven: Number(r.rewards_given),
  createdBy: r.created_by,
  createdAt: iso(r.created_at),
  lastStampAt: r.last_stamp_at ? iso(r.last_stamp_at) : null,
});

/** The venue's settings (not part of the venue row: only the pay panel, Settings and the loyalty pages read them). */
export async function loyaltyOf(db: Db, venueId: number): Promise<LoyaltySettings> {
  type R = {
    loyalty_on: number;
    loyalty_stamps: number;
    loyalty_min_minor: number | string;
    loyalty_reward: string;
    loyalty_reward_bp?: number | string;
  };
  let r: R | undefined;
  try {
    [r] = await db.query<R>(
      `SELECT loyalty_on, loyalty_stamps, loyalty_min_minor, loyalty_reward, loyalty_reward_bp
         FROM venues WHERE id = ?`,
      [venueId],
    );
  } catch {
    // Migration 0033 not applied yet: the reward is not a discount.
    [r] = await db.query<R>(
      'SELECT loyalty_on, loyalty_stamps, loyalty_min_minor, loyalty_reward FROM venues WHERE id = ?',
      [venueId],
    );
  }
  if (!r) return NO_LOYALTY;
  return {
    on: Number(r.loyalty_on) === 1,
    stamps: Number(r.loyalty_stamps),
    minMinor: Number(r.loyalty_min_minor),
    reward: r.loyalty_reward,
    rewardBp: Number(r.loyalty_reward_bp ?? 0),
  };
}

export async function setLoyalty(db: Db, venueId: number, s: LoyaltySettings) {
  try {
    await db.execute(
      `UPDATE venues SET loyalty_on = ?, loyalty_stamps = ?, loyalty_min_minor = ?, loyalty_reward = ?,
              loyalty_reward_bp = ? WHERE id = ?`,
      [s.on ? 1 : 0, s.stamps, s.minMinor, s.reward, s.rewardBp, venueId],
    );
  } catch (err) {
    // Migration 0033 not applied yet: save the rest, and refuse a discount that could not be stored.
    if (s.rewardBp !== 0) throw err;
    await db.execute(
      `UPDATE venues SET loyalty_on = ?, loyalty_stamps = ?, loyalty_min_minor = ?, loyalty_reward = ? WHERE id = ?`,
      [s.on ? 1 : 0, s.stamps, s.minMinor, s.reward, venueId],
    );
  }
}

/** What the report counts (migration 0032): one more of this on the venue's calendar `day`; no card, no guest. */
const TALLY = {
  cards: `INSERT INTO loyalty_days (venue_id, day, cards_made) VALUES (?, ?, 1)
          ON DUPLICATE KEY UPDATE cards_made = cards_made + 1`,
  stamps: `INSERT INTO loyalty_days (venue_id, day, stamps) VALUES (?, ?, 1)
           ON DUPLICATE KEY UPDATE stamps = stamps + 1`,
  rewards: `INSERT INTO loyalty_days (venue_id, day, rewards) VALUES (?, ?, 1)
            ON DUPLICATE KEY UPDATE rewards = rewards + 1`,
} as const;

async function tally(db: Db, venueId: number, day: string, what: keyof typeof TALLY) {
  // The report must never stop a card, a stamp or a reward: a missing table (migration not yet applied) is ignored.
  await db.execute(TALLY[what], [venueId, day]).catch(() => undefined);
}

/** The month's (or any period's) totals for the report; null when the table is missing. */
export async function loyaltyTotals(
  db: Db,
  venueId: number,
  from: string,
  to: string,
): Promise<{ cards: number; stamps: number; rewards: number } | null> {
  try {
    const [r] = await db.query<{
      cards: number | string | null;
      stamps: number | string | null;
      rewards: number | string | null;
    }>(
      `SELECT SUM(cards_made) AS cards, SUM(stamps) AS stamps, SUM(rewards) AS rewards
         FROM loyalty_days WHERE venue_id = ? AND day BETWEEN ? AND ?`,
      [venueId, from, to],
    );
    return {
      cards: Number(r?.cards ?? 0),
      stamps: Number(r?.stamps ?? 0),
      rewards: Number(r?.rewards ?? 0),
    };
  } catch {
    return null;
  }
}

/** A new empty card with a random code (a clash, never expected, tries another). */
export async function createCard(
  db: Db,
  venueId: number,
  by: string,
  day: string,
): Promise<LoyaltyCard | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCardCode((n) => randomInt(n));
    try {
      const made = await db.execute(
        'INSERT INTO loyalty_cards (venue_id, code, created_by) VALUES (?, ?, ?)',
        [venueId, code, by.slice(0, 80)],
      );
      const [row] = await db.query<Row>(`SELECT ${COLUMNS} FROM loyalty_cards WHERE id = ?`, [
        made.insertId,
      ]);
      if (row) await tally(db, venueId, day, 'cards');
      return row ? toCard(row) : null;
    } catch {
      // try another code
    }
  }
  return null;
}

export async function cardByCode(
  db: Db,
  venueId: number,
  code: string,
): Promise<LoyaltyCard | null> {
  const [row] = await db.query<Row>(
    `SELECT ${COLUMNS} FROM loyalty_cards WHERE venue_id = ? AND code = ?`,
    [venueId, code],
  );
  return row ? toCard(row) : null;
}

/** The venue's cards, newest first; `search` matches the start of a code. */
export async function listCards(db: Db, venueId: number, search = ''): Promise<LoyaltyCard[]> {
  const q = search.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const rows = await db.query<Row>(
    q
      ? `SELECT ${COLUMNS} FROM loyalty_cards WHERE venue_id = ? AND code LIKE ? ORDER BY id DESC LIMIT 200`
      : `SELECT ${COLUMNS} FROM loyalty_cards WHERE venue_id = ? ORDER BY id DESC LIMIT 200`,
    q ? [venueId, `${q}%`] : [venueId],
  );
  return rows.map(toCard);
}

/**
 * Adds a stamp for a paid bill (inside the payment's transaction). 'unknown' when the venue has no such card, so the
 * payment can be refused and the typo fixed; otherwise whether a stamp was added (the bill was big enough).
 */
export async function stampCard(
  tx: Db,
  venueId: number,
  code: string,
  settings: LoyaltySettings,
  grossMinor: number,
  day: string,
): Promise<'unknown' | 'stamped' | 'small'> {
  const card = await cardByCode(tx, venueId, code);
  if (!card) return 'unknown';
  if (!earnsStamp(settings, grossMinor)) return 'small';
  await tx.execute(
    'UPDATE loyalty_cards SET stamps = stamps + 1, last_stamp_at = UTC_TIMESTAMP() WHERE id = ? AND venue_id = ?',
    [card.id, venueId],
  );
  await tally(tx, venueId, day, 'stamps');
  return 'stamped';
}

/** The card's state against the venue's settings. */
export function cardStatus(card: LoyaltyCard, settings: LoyaltySettings): CardStatus {
  return statusOf(card.stamps, settings.stamps);
}

/** A reward is given: `needed` stamps come off, once even if two tablets press it together. */
export async function redeemCard(
  db: Db,
  venueId: number,
  code: string,
  needed: number,
  day: string,
): Promise<boolean> {
  const done = await db.execute(
    `UPDATE loyalty_cards SET stamps = stamps - ?, rewards_given = rewards_given + 1
      WHERE venue_id = ? AND code = ? AND stamps >= ?`,
    [needed, venueId, code, needed],
  );
  if (done.affectedRows !== 1) return false;
  await tally(db, venueId, day, 'rewards');
  return true;
}

/** The scheduled run: cards nobody has stamped or made for LOYALTY_KEEP_DAYS go. */
export async function deleteOldCards(db: Db) {
  await db.execute(
    `DELETE FROM loyalty_cards
      WHERE COALESCE(last_stamp_at, created_at) < UTC_TIMESTAMP() - INTERVAL ? DAY LIMIT 5000`,
    [LOYALTY_KEEP_DAYS],
  );
  // The daily totals have no card or guest in them, and are kept as long as the cards could have been.
  await db
    .execute('DELETE FROM loyalty_days WHERE day < UTC_DATE() - INTERVAL ? DAY LIMIT 5000', [
      LOYALTY_KEEP_DAYS,
    ])
    .catch(() => undefined);
}
