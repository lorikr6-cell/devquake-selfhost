import { addDays } from './dates';

// The optional, voluntary support share (ADR 0119): the owner may choose to give DevQuake a small
// percentage of the venue's net sales (VAT and tips excluded), per day or per month. Nothing is taken
// automatically: Settings shows the amount and a link to pay it on the website. Pure and tested; the
// database parts are in support-data.ts.

/** The largest share the form accepts: 10 % (it is meant to be small). */
export const SUPPORT_MAX_BP = 1000;

export type SupportPeriod = 'day' | 'month';

export interface SupportSettings {
  /** The share in basis points of the net sales (100 = 1 %); 0 = off. */
  bp: number;
  period: SupportPeriod;
  /** When the owner agreed (ISO, UTC), null while off. */
  agreedAt: string | null;
}

export const NO_SUPPORT: SupportSettings = { bp: 0, period: 'month', agreedAt: null };

/**
 * The owner's form, checked; null when not valid. A share above 0 needs the box "it is voluntary"
 * (`agree`), so it is never switched on by accident.
 */
export function checkSupport(
  raw: Record<string, unknown>,
): { bp: number; period: SupportPeriod } | null {
  const bp = raw.bp;
  if (typeof bp !== 'number' || !Number.isInteger(bp) || bp < 0 || bp > SUPPORT_MAX_BP) return null;
  const period = raw.period === 'day' ? 'day' : raw.period === 'month' ? 'month' : null;
  if (!period) return null;
  if (bp > 0 && raw.agree !== true) return null;
  return { bp, period };
}

/** What a share comes to, rounded to a whole minor unit. */
export function supportAmount(netMinor: number, bp: number): number {
  if (netMinor <= 0 || bp <= 0) return 0;
  return Math.round((netMinor * bp) / 10000);
}

export interface SupportSpan {
  from: string;
  to: string;
}

/**
 * The current and the last period on the venue's calendar. A day: today and yesterday. A month: the
 * 1st until today (so far) and the whole previous month.
 */
export function periodsOf(
  period: SupportPeriod,
  today: string,
): { current: SupportSpan; last: SupportSpan } {
  if (period === 'day') {
    const y = addDays(today, -1);
    return { current: { from: today, to: today }, last: { from: y, to: y } };
  }
  const first = `${today.slice(0, 7)}-01`;
  const lastTo = addDays(first, -1);
  return {
    current: { from: first, to: today },
    last: { from: `${lastTo.slice(0, 7)}-01`, to: lastTo },
  };
}

/**
 * The link to pay on the website: an https link on paypal.me or paypal.com, set by the DevQuake owner.
 * For `paypal.me/<name>` the amount and currency are added (`/12.50EUR`) when there is an amount.
 * Null when there is no usable link (then the page shows no pay button).
 */
export function payLink(
  url: string | null | undefined,
  amountMinor: number,
  decimals: number,
  currency: string,
): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (host !== 'paypal.me' && host !== 'paypal.com') return null;
  if (host === 'paypal.me' && amountMinor > 0 && /^[A-Z]{3}$/.test(currency)) {
    const name = u.pathname.split('/').filter(Boolean)[0];
    if (!name) return null;
    const amount = (amountMinor / 10 ** decimals).toFixed(decimals);
    return `https://www.paypal.me/${encodeURIComponent(name)}/${amount}${currency}`;
  }
  return u.toString();
}
