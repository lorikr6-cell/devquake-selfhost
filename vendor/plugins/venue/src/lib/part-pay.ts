import { MAX_SHARES } from './pay-parts';
import { mayPayByCard } from './stripe';

// A guest pays only their share of an open bill by card (migration 0039, ADR 0119). Pure and tested.

/** At most this many sessions for parts per bill (twenty guests and a few retries). */
export const MAX_PART_SESSIONS = 30;

/** What is still to pay on a bill after the parts paid online. Never below 0. */
export const remainingMinor = (total: number, prepaid: number): number =>
  Math.max(0, total - prepaid);

/**
 * The amount a guest asks to pay, checked against what is still unpaid: a whole number of minor units, above 0,
 * at most the rest, and one Stripe takes (its smallest charge applies to every part, the last one too: a rest
 * below it is paid at the table). Returns the amount or null.
 */
export function checkPartAmount(
  raw: unknown,
  remaining: number,
  currency: string,
  decimals: number,
): number | null {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw <= 0 || raw > remaining)
    return null;
  return mayPayByCard(raw, currency, decimals) ? raw : null;
}

/**
 * "One of N": the share of the whole bill for one of `guests` people, rounded up so that N shares always cover
 * the bill, and never more than what is still unpaid (the last guest pays the rest). Null for fewer than 2 or
 * more than MAX_SHARES guests.
 */
export function shareAmount(total: number, remaining: number, guests: number): number | null {
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  if (!Number.isInteger(guests) || guests < 2 || guests > MAX_SHARES) return null;
  return Math.min(Math.ceil(total / guests), remaining);
}
