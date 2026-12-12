import { describe, expect, it } from 'vitest';
import { checkParts, equalShares, partsOfShares } from './pay-parts';

describe('checkParts', () => {
  it('accepts amounts that add up to what is due and names the biggest method', () => {
    expect(checkParts({ cash: 1000, card: 2500 }, 3500)).toEqual({
      parts: { cash: 1000, card: 2500, other: 0 },
      main: 'card',
    });
    expect(checkParts({ cash: 500, other: 500 }, 1000)?.main).toBe('cash');
  });
  it('accepts a single method and nothing when the gift card paid it all', () => {
    expect(checkParts({ card: 700 }, 700)?.main).toBe('card');
    expect(checkParts({}, 0)?.parts).toEqual({ cash: 0, card: 0, other: 0 });
  });
  it('refuses a wrong total, negatives, fractions, strings and non-objects', () => {
    expect(checkParts({ cash: 100, card: 100 }, 300)).toBeNull();
    expect(checkParts({ cash: -100, card: 400 }, 300)).toBeNull();
    expect(checkParts({ cash: 1.5, card: 1.5 }, 3)).toBeNull();
    expect(checkParts({ cash: '300' }, 300)).toBeNull();
    expect(checkParts(null, 0)).toBeNull();
    expect(checkParts([300], 300)).toBeNull();
  });
});

describe('equalShares', () => {
  it('divides evenly and gives the leftover units to the first shares', () => {
    expect(equalShares(900, 3)).toEqual([300, 300, 300]);
    expect(equalShares(1000, 3)).toEqual([334, 333, 333]);
    expect(equalShares(1, 2)).toEqual([1, 0]);
    expect(equalShares(0, 4)).toEqual([0, 0, 0, 0]);
  });
  it('always adds up to what is due', () => {
    for (const due of [1, 7, 999, 12345, 100003])
      for (let n = 2; n <= 20; n++)
        expect(equalShares(due, n)!.reduce((a, b) => a + b, 0)).toBe(due);
  });
  it('refuses fewer than two or too many guests and bad amounts', () => {
    expect(equalShares(1000, 1)).toBeNull();
    expect(equalShares(1000, 21)).toBeNull();
    expect(equalShares(1000, 2.5)).toBeNull();
    expect(equalShares(-5, 2)).toBeNull();
    expect(equalShares(1.5, 2)).toBeNull();
  });
});

describe('partsOfShares', () => {
  it('adds each share to its own method, so checkParts accepts the result', () => {
    const shares = equalShares(1000, 3)!;
    const parts = partsOfShares(shares, ['cash', 'card', 'card']);
    expect(parts).toEqual({ cash: 334, card: 666, other: 0 });
    expect(checkParts(parts, 1000)?.main).toBe('card');
  });
  it('takes a missing method as cash', () => {
    expect(partsOfShares([5, 5], ['other'])).toEqual({ cash: 5, card: 0, other: 5 });
  });
});
