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
