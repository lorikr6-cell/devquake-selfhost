import { describe, expect, it } from 'vitest';
import { CAPTION_MAX, checkCaption } from './landing-photos';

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
