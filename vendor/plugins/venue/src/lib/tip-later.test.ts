import { describe, expect, it } from 'vitest';
import { checkTipAmount, minTip, tipOffer, withinTipWindow } from './tip-later';

const tips = { tipMode: 'percent', tipPercents: [1000, 1500, 2000], tipFixedMinor: 0 } as const;

describe('withinTipWindow', () => {
  const at = new Date('2026-12-12T12:00:00Z');
  it('accepts a tip for 24 hours after paying', () => {
    expect(withinTipWindow(at, new Date('2026-12-12T12:01:00Z'))).toBe(true);
    expect(withinTipWindow(at, new Date('2026-12-13T12:00:00Z'))).toBe(true);
    expect(withinTipWindow(at, new Date('2026-12-13T12:00:01Z'))).toBe(false);
  });
  it('refuses an open bill and a time before paying', () => {
    expect(withinTipWindow(null)).toBe(false);
    expect(withinTipWindow(at, new Date('2026-12-12T11:00:00Z'))).toBe(false);
  });
});

describe('minTip', () => {
  it('follows Stripe’s smallest charge', () => {
    expect(minTip('EUR', 2)).toBe(50);
    expect(minTip('HUF', 0)).toBe(175);
  });
});

describe('tipOffer', () => {
  it('offers the venue’s percentages of the net and a range for the free amount', () => {
    const o = tipOffer(10000, 12700, { ...tips, tipPercents: [...tips.tipPercents] }, 'EUR', 2)!;
    expect(o.choices.map((c) => c.amount)).toEqual([1000, 1500, 2000]);
    expect(o.min).toBe(50);
    expect(o.max).toBe(12700);
  });
  it('leaves out choices Stripe cannot take', () => {
    const o = tipOffer(100, 127, { ...tips, tipPercents: [...tips.tipPercents] }, 'EUR', 2)!;
    expect(o.choices).toEqual([]);
  });
  it('is off when the venue has no tips', () => {
    expect(
      tipOffer(10000, 12700, { tipMode: 'off', tipPercents: [], tipFixedMinor: 0 }, 'EUR', 2),
    ).toBeNull();
  });
});

describe('checkTipAmount', () => {
  const offer = { choices: [], min: 50, max: 5000 };
  it('takes whole amounts inside the range only', () => {
    expect(checkTipAmount(500, offer)).toBe(500);
    expect(checkTipAmount(49, offer)).toBeNull();
    expect(checkTipAmount(5001, offer)).toBeNull();
    expect(checkTipAmount(10.5, offer)).toBeNull();
    expect(checkTipAmount('500', offer)).toBeNull();
    expect(checkTipAmount(null, offer)).toBeNull();
  });
});
