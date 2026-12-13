// How a paid bill was paid, and where a refund of it goes (0.123.0). Pure and tested.

/** The amounts a bill was paid with, in minor units. */
export interface Tenders {
  gift: number;
  card: number;
  other: number;
  cash: number;
}

/** A refund goes back in this order: onto the gift card first (a gift card is never turned into money), cash last. */
const ORDER = ['gift', 'card', 'other', 'cash'] as const;

const none = (): Tenders => ({ gift: 0, card: 0, other: 0, cash: 0 });

/** What a bill was paid with. Bills paid before the amounts per method were kept have only `payment`. */
export function tendersOf(bill: {
  payment: 'cash' | 'card' | 'other' | null;
  gross: number;
  gift: number;
  cash: number;
  card: number;
  other: number;
}): Tenders {
  const out = { gift: bill.gift, card: bill.card, other: bill.other, cash: bill.cash };
  if (out.cash + out.card + out.other === 0 && bill.gross > bill.gift)
    out[bill.payment ?? 'other'] = bill.gross - bill.gift;
  return out;
}

/**
 * Splits a refund of `amount` over the ways the bill was paid, after `already` was refunded before. `giftGone`: the
 * gift card was cancelled or deleted, so its part is handed back in cash. `left` is what stays on the bill.
 */
export function refundTenders(
  paid: Tenders,
  already: number,
  amount: number,
  giftGone = false,
): { back: Tenders; left: Tenders } {
  const back = none();
  const left = none();
  let skip = Math.max(0, already);
  let take = Math.max(0, amount);
  for (const t of ORDER) {
    const skipped = Math.min(skip, paid[t]);
    skip -= skipped;
    const open = paid[t] - skipped;
    back[t] = Math.min(take, open);
    take -= back[t];
    left[t] = open - back[t];
  }
  if (giftGone) {
    back.cash += back.gift;
    back.gift = 0;
  }
  return { back, left };
}
