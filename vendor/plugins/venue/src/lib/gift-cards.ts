import { PAYMENTS, type Payment } from './bill';

// Gift cards (migration 0026): sold at the till for an amount, paid with at the end of a bill. Pure;
// the database parts are in gift-data.ts. No guest data: a card is only a code and an amount.

/** Letters and digits without the ones that look alike (no 0/O, 1/I/L): easy to read out and type. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 10;
/** The largest card (in minor units) is a safety net against a typed extra zero. */
export const MAX_SALE_MINOR = 100_000_000;
/** A card with nothing left is deleted this long after its last use or its sale. */
export const GIFT_KEEP_DAYS = 730;

/** A new random code from random numbers `random(n)` in [0, n) (crypto in production). */
export function makeCode(random: (n: number) => number): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[random(ALPHABET.length)];
  return code;
}

/** "abcde-fghjk" or "abcde fghjk" typed by hand → "ABCDEFGHJK"; null when it cannot be a code. */
export function cleanCode(raw: unknown): string | null {
  const code = String(raw ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

/** A code for people to read: "ABCDE-FGHJK". */
export const showCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;

export type SaleError = 'giftAmount' | 'payment';

/** A sale as typed: the amount in minor units (a whole number above 0) and how it is paid for. */
export function checkSale(
  amountMinor: unknown,
  payment: unknown,
): { ok: true; amount: number; payment: Payment } | { ok: false; error: SaleError } {
  const amount = Number(amountMinor);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_SALE_MINOR)
    return { ok: false, error: 'giftAmount' };
  if (!PAYMENTS.includes(payment as Payment)) return { ok: false, error: 'payment' };
  return { ok: true, amount, payment: payment as Payment };
}

/** What a card pays of a bill: the smaller of its balance and what is due; never negative. */
export const appliedAmount = (balanceMinor: number, dueMinor: number) =>
  Math.max(0, Math.min(balanceMinor, dueMinor));

/**
 * How the rest of a bill (after the gift card) is split over the payment methods: the whole rest goes
 * to the method the waiter chose. Gift card sales take in cash, card or other money the same way.
 */
export function split(paid: number, payment: Payment) {
  return {
    cash: payment === 'cash' ? paid : 0,
    card: payment === 'card' ? paid : 0,
    other: payment === 'other' ? paid : 0,
  };
}
