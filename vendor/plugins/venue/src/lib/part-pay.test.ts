import { describe, expect, it } from 'vitest';
import { MAX_SHARES } from './pay-parts';
import { checkPartAmount, remainingMinor, shareAmount } from './part-pay';

describe('remainingMinor', () => {
  it('is what is unpaid, never negative', () => {
    expect(remainingMinor(10_000, 2_500)).toBe(7_500);
    expect(remainingMinor(10_000, 12_000)).toBe(0);
  });
});

describe('checkPartAmount', () => {
  it('accepts whole amounts up to the rest', () => {
    expect(checkPartAmount(2_500, 10_000, 'EUR', 2)).toBe(2_500);
    expect(checkPartAmount(10_000, 10_000, 'EUR', 2)).toBe(10_000);
  });
  it('refuses more than the rest, zero, fractions and non-numbers', () => {
    expect(checkPartAmount(10_001, 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount(0, 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount(-5, 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount(12.5, 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount('2500', 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount(null, 10_000, 'EUR', 2)).toBeNull();
  });
  it('refuses what Stripe would refuse (below its smallest charge)', () => {
    expect(checkPartAmount(40, 10_000, 'EUR', 2)).toBeNull();
    expect(checkPartAmount(50, 10_000, 'EUR', 2)).toBe(50);
    expect(checkPartAmount(100, 100_000, 'HUF', 0)).toBeNull();
    expect(checkPartAmount(175, 100_000, 'HUF', 0)).toBe(175);
  });
});

describe('shareAmount', () => {
  it('rounds up so the shares cover the bill', () => {
    expect(shareAmount(10_000, 10_000, 3)).toBe(3_334);
    expect(shareAmount(10_000, 10_000, 4)).toBe(2_500);
  });
  it('is never more than what is still unpaid', () => {
    expect(shareAmount(10_000, 1_000, 4)).toBe(1_000);
  });
  it('refuses a group of one, too many guests and an empty bill', () => {
    expect(shareAmount(10_000, 10_000, 1)).toBeNull();
    expect(shareAmount(10_000, 10_000, MAX_SHARES + 1)).toBeNull();
    expect(shareAmount(0, 0, 3)).toBeNull();
    expect(shareAmount(10_000, 10_000, 2.5)).toBeNull();
  });
});
