import { tipChoices, type TipSettings } from './model';
import { mayPayByCard } from './stripe';

// A tip left after the bill was paid (Venue 0.74.0): the paid bill's page offers the venue's tip choices, or an
// amount of the guest's own, for 24 hours; the money goes to the venue's own Stripe account like the bill's
// payment and counts as tips (and card takings) of the day it arrives. Pure and tested.

export const TIP_WINDOW_HOURS = 24;
export const MAX_TIPS_PER_BILL = 5;
/** How long a paid tip stays on the floor's notice (hours) and at most how many are shown. */
export const TIP_NOTICE_HOURS = 3;
export const TIP_NOTICE_MAX = 5;

/** Whether a bill finalised at `finalizedAt` still accepts a tip at `now`. */
export function withinTipWindow(finalizedAt: Date | null, now: Date = new Date()): boolean {
  if (!finalizedAt) return false;
  const age = now.getTime() - finalizedAt.getTime();
  return age >= 0 && age <= TIP_WINDOW_HOURS * 3600_000;
}

export interface TipOffer {
  /** The venue's own choices (a percentage of the bill before VAT, or the fixed tip), each payable by card. */
  choices: { percent: number | null; amount: number }[];
  /** The smallest and largest amount a guest may type. */
  min: number;
  max: number;
}

/** The smallest tip Stripe can take, in minor units: found by trying (the minimum differs per currency). */
export function minTip(currency: string, decimals: number): number {
  for (let m = 1; m <= 20_000; m += 1) if (mayPayByCard(m, currency, decimals)) return m;
  return 20_000;
}

/**
 * What a guest may leave: the venue's choices that Stripe can take, and a free amount between the smallest
 * payable tip and the bill's items (a tip bigger than the bill is refused: probably a typing mistake). Null when the
 * venue has tips off.
 */
export function tipOffer(
  netMinor: number,
  grossMinor: number,
  tips: TipSettings,
  currency: string,
  decimals: number,
): TipOffer | null {
  if (tips.tipMode === 'off') return null;
  const min = minTip(currency, decimals);
  const choices = tipChoices(netMinor, tips).filter(
    (c) => c.amount > 0 && mayPayByCard(c.amount, currency, decimals),
  );
  return { choices, min, max: Math.max(min, grossMinor) };
}

/** A typed or chosen amount, or null when it is not a whole number inside the offer. */
export function checkTipAmount(raw: unknown, offer: TipOffer): number | null {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return null;
  return raw >= offer.min && raw <= offer.max ? raw : null;
}
