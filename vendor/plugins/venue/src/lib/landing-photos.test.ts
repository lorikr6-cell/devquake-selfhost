import { describe, expect, it } from 'vitest';
import { CAPTION_MAX, checkCaption, moved } from './landing-photos';

describe('checkCaption', () => {
  it('trims, joins lines and shortens', () => {
    expect(checkCaption('  Our \n terrace ')).toBe('Our terrace');
    expect(checkCaption('x'.repeat(200))?.length).toBe(CAPTION_MAX);
  });
  it('allows no caption', () => {
    expect(checkCaption('')).toBe('');
    expect(checkCaption(undefined)).toBe('');
  });
  it('refuses web addresses', () => {
    expect(checkCaption('see https://x.io')).toBeNull();
    expect(checkCaption('www.shop.com')).toBeNull();
  });
});

describe('moved', () => {
  it('moves one place and stops at the ends', () => {
    expect(moved([1, 2, 3], 2, 'earlier')).toEqual([2, 1, 3]);
    expect(moved([1, 2, 3], 2, 'later')).toEqual([1, 3, 2]);
    expect(moved([1, 2, 3], 1, 'earlier')).toEqual([1, 2, 3]);
    expect(moved([1, 2, 3], 3, 'later')).toEqual([1, 2, 3]);
    expect(moved([1, 2, 3], 9, 'later')).toEqual([1, 2, 3]);
  });
});
