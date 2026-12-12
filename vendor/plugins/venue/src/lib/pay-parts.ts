import { PAYMENTS, type Payment } from './bill';

// Paying one bill with more than one method (migration 0029). Pure and tested.

export interface PayParts {
  cash: number;
  card: number;
  other: number;
}

/**
 * The amounts the guests paid in each method, as sent by the till: whole minor units, none negative, and together
 * exactly what is due (the total minus a gift card's part). Returns them with the method that took the most
 * (the first in cash, card, other on a tie), or null when they are not valid.
 */
export function checkParts(raw: unknown, due: number): { parts: PayParts; main: Payment } | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const parts: PayParts = { cash: 0, card: 0, other: 0 };
  for (const p of PAYMENTS) {
    const v = input[p];
    if (v === undefined || v === null) continue;
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) return null;
    parts[p] = v;
  }
  if (parts.cash + parts.card + parts.other !== due) return null;
  const main = PAYMENTS.reduce((best, p) => (parts[p] > parts[best] ? p : best), PAYMENTS[0]);
  return { parts, main };
}

/** The most guests the equal-share helper divides a bill between. */
export const MAX_SHARES = 20;

/**
 * Dividing what is due equally between `guests` people, in whole minor units: every share is the same
 * except that the leftover units go one each to the first shares, so the shares always add up to `due`.
 * Returns null for fewer than 2 or more than MAX_SHARES guests or a negative amount.
 */
export function equalShares(due: number, guests: number): number[] | null {
  if (!Number.isSafeInteger(due) || due < 0) return null;
  if (!Number.isInteger(guests) || guests < 2 || guests > MAX_SHARES) return null;
  const base = Math.floor(due / guests);
  const extra = due - base * guests;
  return Array.from({ length: guests }, (_, i) => base + (i < extra ? 1 : 0));
}

/** What each method takes when every share is paid with its own method (shares and methods in the same order). */
export function partsOfShares(shares: number[], methods: Payment[]): PayParts {
  const parts: PayParts = { cash: 0, card: 0, other: 0 };
  shares.forEach((amount, i) => {
    parts[methods[i] ?? 'cash'] += amount;
  });
  return parts;
}
