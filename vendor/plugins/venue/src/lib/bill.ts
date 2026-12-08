// A bill's numbers (pure, tested): prices on the menu include VAT, so each line's VAT is taken
// out of its gross price; the tip is counted on the bill before VAT (the owner's rule), as the
// owner set it up (off, the guest's chosen percentage, or a fixed tip).

import type { TipSettings } from './model';

export interface BillLine {
  priceMinor: number;
  vatRate: number;
  qty: number;
  delivered: number;
}

export interface BillTotals {
  /** The items before any discount, VAT included. */
  subtotal: number;
  /** The discount given (owner's or manager's), VAT included. */
  discount: number;
  /** What the guest pays for the items after the discount, VAT included. */
  gross: number;
  /** The same without VAT. */
  net: number;
  /** VAT by rate: the part of the gross that is VAT. */
  vat: { rate: number; net: number; vat: number }[];
  tip: number;
  /** Gross plus tip. */
  total: number;
  /** Items still to bring (quantities). */
  pending: number;
}

/** The part of a VAT-included amount without VAT, rounded to the minor unit. */
export const netOf = (gross: number, rate: number) => Math.round((gross * 10000) / (10000 + rate));

/** The guest's tip choice: a percentage (basis points), the fixed tip, or none. */
export interface TipChoice {
  percent: number | null;
  fixed: boolean;
}

export function tipFor(net: number, tips: TipSettings, choice: TipChoice): number {
  if (tips.tipMode === 'off') return 0;
  if (tips.tipMode === 'fixed') return choice.fixed ? tips.tipFixedMinor : 0;
  if (choice.percent === null || !tips.tipPercents.includes(choice.percent)) return 0;
  return Math.round((net * choice.percent) / 10000);
}

/**
 * A discount on a bill: a percentage (basis points, 1 to 10000) or a fixed amount, never both.
 * It is given by the owner or a manager, before the tip, and lowers every VAT rate's share.
 */
export interface Discount {
  percent: number | null;
  fixedMinor: number;
}
export const NO_DISCOUNT: Discount = { percent: null, fixedMinor: 0 };
export const DISCOUNT_PERCENT_MAX = 10000;

/** The discount as the form sends it (null when invalid): a percentage or a fixed amount. */
export function checkDiscount(raw: { percent?: unknown; fixedMinor?: unknown }): Discount | null {
  const hasPercent = raw.percent !== undefined && raw.percent !== null;
  const hasFixed = raw.fixedMinor !== undefined && raw.fixedMinor !== null;
  if (hasPercent === hasFixed) return hasPercent ? null : NO_DISCOUNT;
  if (hasPercent) {
    const p = raw.percent;
    return typeof p === 'number' && Number.isInteger(p) && p >= 1 && p <= DISCOUNT_PERCENT_MAX
      ? { percent: p, fixedMinor: 0 }
      : null;
  }
  const f = raw.fixedMinor;
  return typeof f === 'number' && Number.isSafeInteger(f) && f >= 1
    ? { percent: null, fixedMinor: f }
    : null;
}

/** How much each VAT group's gross goes down (same order as `grosses`); a fixed amount is shared by size. */
export function discountShares(grosses: number[], d: Discount): number[] {
  const total = grosses.reduce((a, b) => a + b, 0);
  if (total <= 0) return grosses.map(() => 0);
  if (d.percent !== null)
    return grosses.map((g) => Math.min(g, Math.round((g * d.percent!) / 10000)));
  const fixed = Math.min(Math.max(0, d.fixedMinor), total);
  if (!fixed) return grosses.map(() => 0);
  const shares = grosses.map((g) => Math.floor((fixed * g) / total));
  // The rounding left-over goes to the largest group, so the shares add up to the amount.
  const left = fixed - shares.reduce((a, b) => a + b, 0);
  const biggest = grosses.indexOf(Math.max(...grosses));
  shares[biggest] = shares[biggest]! + left;
  return shares;
}

export function billTotals(
  lines: BillLine[],
  tips: TipSettings,
  choice: TipChoice,
  discountOf: Discount = NO_DISCOUNT,
): BillTotals {
  const byRate = new Map<number, number>();
  let pending = 0;
  for (const l of lines) {
    byRate.set(l.vatRate, (byRate.get(l.vatRate) ?? 0) + l.priceMinor * l.qty);
    pending += Math.max(0, l.qty - l.delivered);
  }
  const groups = [...byRate.entries()].sort((a, b) => b[0] - a[0]);
  const shares = discountShares(
    groups.map((g) => g[1]),
    discountOf,
  );
  const vat = groups.map(([rate, before], i) => {
    const gross = before - shares[i]!;
    const net = netOf(gross, rate);
    return { rate, net, vat: gross - net };
  });
  const subtotal = groups.reduce((a, g) => a + g[1], 0);
  const discount = shares.reduce((a, b) => a + b, 0);
  const gross = subtotal - discount;
  const net = vat.reduce((a, v) => a + v.net, 0);
  const tip = tipFor(net, tips, choice);
  return { subtotal, discount, gross, net, vat, tip, total: gross + tip, pending };
}

/** A random code of `length` letters and digits without look-alikes (0/O, 1/l/I). */
export function newCode(length: number, random: (n: number) => number): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[random(alphabet.length)];
  return out;
}

export const TABLE_CODE = /^[a-zA-Z2-9]{10}$/;
export const BILL_CODE = /^[a-zA-Z2-9]{12}$/;

/** Finalised bills are deleted after this many days; the numbers stay (sales_days, sales_items). */
export const BILL_KEEP_DAYS = 183;
/** A staff member stays on a tablet this long after their PIN, unless someone switches. */
export const TABLET_SHIFT_HOURS = 8;
/** Wrong PINs in a row before that staff member waits PIN_WAIT_MINUTES on that venue. */
export const PIN_TRIES = 5;
export const PIN_WAIT_MINUTES = 15;
export const PAYMENTS = ['cash', 'card', 'other'] as const;
export type Payment = (typeof PAYMENTS)[number];
export const QTY_MAX = 99;
/** A void's reason, at most this long. */
export const VOID_REASON_MAX = 80;
/** Voids are kept this long for the closing reports, then deleted. */
export const VOID_KEEP_DAYS = 400;
export const NOTE_MAX = 120;
