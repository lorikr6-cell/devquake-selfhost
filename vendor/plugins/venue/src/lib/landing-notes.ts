// The "good to know" notes of the venue page: what Venue already knows about the venue, as short facts (pure, tested).

export type NoteKey =
  | 'knowVat'
  | 'knowAllergens'
  | 'knowHappy'
  | 'knowLoyalty'
  | 'knowLoyaltyPlain'
  | 'knowCard'
  | 'knowBooking'
  | 'knowOrder';

export interface NoteInput {
  /** Whether the menu is shown on the page (VAT and allergen notes only make sense with prices). */
  menuShown: boolean;
  happyHours: boolean;
  loyalty: { on: boolean; stamps: number; reward: string } | null;
  cardPay: boolean;
  booking: { online: boolean; maxParty: number; noticeHours: number };
  guestOrders: boolean;
}

export interface Note {
  key: NoteKey;
  values: Record<string, string | number>;
}

/** The notes that apply, in a fixed order. */
export function notesOf(i: NoteInput): Note[] {
  const out: Note[] = [];
  if (i.menuShown) {
    out.push({ key: 'knowVat', values: {} });
    out.push({ key: 'knowAllergens', values: {} });
  }
  if (i.menuShown && i.happyHours) out.push({ key: 'knowHappy', values: {} });
  if (i.loyalty?.on && i.loyalty.stamps > 0)
    out.push({
      key: i.loyalty.reward.trim() ? 'knowLoyalty' : 'knowLoyaltyPlain',
      values: { stamps: i.loyalty.stamps, reward: i.loyalty.reward.trim() },
    });
  if (i.cardPay) out.push({ key: 'knowCard', values: {} });
  if (i.booking.online)
    out.push({
      key: 'knowBooking',
      values: { max: i.booking.maxParty, hours: i.booking.noticeHours },
    });
  if (i.guestOrders) out.push({ key: 'knowOrder', values: {} });
  return out;
}
