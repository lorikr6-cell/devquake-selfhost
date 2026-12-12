// Loyalty stamp cards (migration 0030): a card is a random code with a number of stamps, no guest data.
// Pure and tested; the database parts are in loyalty-data.ts.

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CARD_CODE_LENGTH = 8;
/** A card nobody has stamped for this long is deleted by the scheduled run. */
export const LOYALTY_KEEP_DAYS = 730;
export const STAMPS_MIN = 2;
export const STAMPS_MAX = 30;
export const REWARD_MAX = 80;

export interface LoyaltySettings {
  on: boolean;
  /** Stamps for one reward. */
  stamps: number;
  /** The smallest bill (minor units, VAT included, after any discount) that earns a stamp. */
  minMinor: number;
  /** What the reward is, in the owner's words. */
  reward: string;
  /** The reward as a discount on the bill in basis points (1000 = 10 %), given at payment; 0 = handed over, no discount. */
  rewardBp: number;
}

export const NO_LOYALTY: LoyaltySettings = {
  on: false,
  stamps: 10,
  minMinor: 0,
  reward: '',
  rewardBp: 0,
};

/**
 * The owner's form, checked; null when not valid (a reward text is needed once it is switched on).
 * `rewardBp` may be left out (the older apps do not send it): `keepBp`, what is stored now, stays then.
 */
export function checkLoyalty(raw: Record<string, unknown>, keepBp = 0): LoyaltySettings | null {
  const on = raw.on === true;
  const stamps = raw.stamps;
  const minMinor = raw.minMinor ?? 0;
  const reward = (typeof raw.reward === 'string' ? raw.reward : '').replace(/\s+/g, ' ').trim();
  if (typeof stamps !== 'number' || !Number.isInteger(stamps)) return null;
  if (stamps < STAMPS_MIN || stamps > STAMPS_MAX) return null;
  if (typeof minMinor !== 'number' || !Number.isSafeInteger(minMinor) || minMinor < 0) return null;
  if (reward.length > REWARD_MAX || (on && !reward)) return null;
  const rewardBp = raw.rewardBp ?? keepBp;
  if (typeof rewardBp !== 'number' || !Number.isInteger(rewardBp)) return null;
  if (rewardBp < 0 || rewardBp > 10_000) return null;
  return { on, stamps, minMinor, reward, rewardBp };
}

/** Does a bill of this size (minor units) earn a stamp? */
export const earnsStamp = (s: LoyaltySettings, grossMinor: number) =>
  s.on && grossMinor > 0 && grossMinor >= s.minMinor;

export interface CardStatus {
  stamps: number;
  needed: number;
  /** A reward can be given now. */
  ready: boolean;
  /** Stamps still missing for the next reward (0 when ready). */
  missing: number;
}

export function statusOf(stamps: number, needed: number): CardStatus {
  return { stamps, needed, ready: stamps >= needed, missing: Math.max(0, needed - stamps) };
}

/** A new random code from random numbers `random(n)` in [0, n) (crypto in production). */
export function makeCardCode(random: (n: number) => number): string {
  let code = '';
  for (let i = 0; i < CARD_CODE_LENGTH; i++) code += ALPHABET[random(ALPHABET.length)];
  return code;
}

/** "abcd-efgh" typed by hand → "ABCDEFGH"; null when it cannot be a card code. */
export function cleanCardCode(raw: unknown): string | null {
  const code = String(raw ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
  return code.length === CARD_CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c))
    ? code
    : null;
}

/** For people to read: "ABCD-EFGH". */
export const showCardCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
