import { describe, expect, it } from 'vitest';
import { checkParts } from './pay-parts';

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
