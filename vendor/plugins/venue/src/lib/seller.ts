// The seller as printed on a payment note, kept as it was when the bill was paid (pure, tested): later changes of
// the venue's name, legal details, logo, currency or tip settings must not change an old note.

import type { TipSettings } from './model';
import { missingLegal, type LegalDetails } from './receipt';

export interface Seller {
  name: string;
  country: string;
  currency: string;
  decimals: number;
  tips: TipSettings;
  legal: LegalDetails;
  logo: string | null;
}

type SellerSource = Omit<Seller, 'logo'>;

/** What is kept, with its keys in a fixed order so the same details always give the same text (and one copy). */
export function sellerJson(v: SellerSource, logo: string | null): string {
  const l = v.legal;
  return JSON.stringify({
    name: v.name,
    country: v.country,
    currency: v.currency,
    decimals: v.decimals,
    tips: {
      tipMode: v.tips.tipMode,
      tipPercents: v.tips.tipPercents,
      tipFixedMinor: v.tips.tipFixedMinor,
    },
    legal: {
      legalName: l.legalName,
      address: l.address,
      taxId: l.taxId,
      regNo: l.regNo,
      phone: l.phone,
      prefix: l.prefix,
      footer: l.footer,
    },
    logo,
  });
}

export function parseSeller(json: string | null | undefined): Seller | null {
  if (!json) return null;
  try {
    const s = JSON.parse(json) as Partial<Seller>;
    if (typeof s.name !== 'string' || typeof s.currency !== 'string' || !s.tips || !s.legal)
      return null;
    return s as Seller;
  } catch {
    return null;
  }
}

/**
 * The venue and logo to print a bill with. Without a kept copy: the current ones. When the copy lacks a detail a
 * note cannot go without (the owner had not filled it in yet), the details and logo are the current ones, so that
 * filling them in repairs the note; the money settings stay as they were.
 */
export function asPaid<V extends SellerSource>(
  venue: V,
  logo: string | null,
  kept: Seller | null,
): { venue: V; logo: string | null } {
  if (!kept) return { venue, logo };
  const complete = missingLegal(kept.legal).length === 0;
  return {
    venue: {
      ...venue,
      name: complete ? kept.name : venue.name,
      country: complete ? kept.country : venue.country,
      legal: complete
        ? kept.legal
        : // The number printed stays the one the bill was paid under.
          { ...venue.legal, prefix: kept.legal.prefix },
      currency: kept.currency,
      decimals: kept.decimals,
      tips: kept.tips,
    },
    logo: complete ? kept.logo : logo,
  };
}
