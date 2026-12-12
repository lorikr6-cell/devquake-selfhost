import { describe, expect, it } from 'vitest';
import { notesOf } from './landing-notes';

const base = {
  menuShown: true,
  happyHours: false,
  loyalty: null,
  cardPay: false,
  booking: { online: false, maxParty: 8, noticeHours: 2 },
  guestOrders: false,
};

describe('good to know notes', () => {
  it('always says prices include VAT and where allergens are, when the menu is shown', () => {
    expect(notesOf(base).map((n) => n.key)).toEqual(['knowVat', 'knowAllergens']);
    expect(notesOf({ ...base, menuShown: false })).toEqual([]);
  });
  it('adds a note for each feature the venue has switched on', () => {
    const n = notesOf({
      ...base,
      happyHours: true,
      loyalty: { on: true, stamps: 8, reward: 'a free coffee' },
      cardPay: true,
      booking: { online: true, maxParty: 10, noticeHours: 3 },
      guestOrders: true,
    });
    expect(n.map((x) => x.key)).toEqual([
      'knowVat',
      'knowAllergens',
      'knowHappy',
      'knowLoyalty',
      'knowCard',
      'knowBooking',
      'knowOrder',
    ]);
    expect(n[3]!.values).toEqual({ stamps: 8, reward: 'a free coffee' });
    expect(notesOf({ ...base, loyalty: { on: true, stamps: 5, reward: ' ' } })[2]!.key).toBe(
      'knowLoyaltyPlain',
    );
    expect(n[5]!.values).toEqual({ max: 10, hours: 3 });
  });
  it('ignores a loyalty card that is off', () => {
    expect(notesOf({ ...base, loyalty: { on: false, stamps: 8, reward: 'x' } }).length).toBe(2);
  });
});
