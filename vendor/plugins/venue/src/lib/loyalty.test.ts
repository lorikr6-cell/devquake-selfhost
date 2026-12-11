import { describe, expect, it } from 'vitest';
import {
  CARD_CODE_LENGTH,
  NO_LOYALTY,
  checkLoyalty,
  cleanCardCode,
  earnsStamp,
  makeCardCode,
  showCardCode,
  statusOf,
} from './loyalty';

describe('checkLoyalty', () => {
  it('accepts a valid form and trims the reward', () => {
    expect(
      checkLoyalty({ on: true, stamps: 10, minMinor: 500, reward: '  A free  coffee ' }),
    ).toEqual({
      on: true,
      stamps: 10,
      minMinor: 500,
      reward: 'A free coffee',
    });
  });
  it('allows an empty reward only while it is switched off', () => {
    expect(checkLoyalty({ on: false, stamps: 8, reward: '' })?.on).toBe(false);
    expect(checkLoyalty({ on: true, stamps: 8, reward: ' ' })).toBeNull();
  });
  it('refuses odd numbers and long texts', () => {
    expect(checkLoyalty({ on: true, stamps: 1, reward: 'x' })).toBeNull();
    expect(checkLoyalty({ on: true, stamps: 31, reward: 'x' })).toBeNull();
    expect(checkLoyalty({ on: true, stamps: 5.5, reward: 'x' })).toBeNull();
    expect(checkLoyalty({ on: true, stamps: 5, minMinor: -1, reward: 'x' })).toBeNull();
    expect(checkLoyalty({ on: true, stamps: 5, reward: 'x'.repeat(81) })).toBeNull();
    expect(checkLoyalty({ on: true, stamps: '5', reward: 'x' })).toBeNull();
  });
});

describe('earnsStamp and statusOf', () => {
  const s = { ...NO_LOYALTY, on: true, minMinor: 500 };
  it('needs the programme on and a big enough bill', () => {
    expect(earnsStamp(s, 500)).toBe(true);
    expect(earnsStamp(s, 499)).toBe(false);
    expect(earnsStamp({ ...s, on: false }, 5000)).toBe(false);
    expect(earnsStamp({ ...s, minMinor: 0 }, 0)).toBe(false);
  });
  it('is ready from the needed number of stamps', () => {
    expect(statusOf(9, 10)).toEqual({ stamps: 9, needed: 10, ready: false, missing: 1 });
    expect(statusOf(12, 10)).toMatchObject({ ready: true, missing: 0 });
  });
});

describe('codes', () => {
  it('makes readable codes and cleans typed ones', () => {
    const code = makeCardCode((n) => n - 1);
    expect(code).toHaveLength(CARD_CODE_LENGTH);
    expect(cleanCardCode(showCardCode('ABCDEFGH'))).toBe('ABCDEFGH');
    expect(cleanCardCode('abcd efgh')).toBe('ABCDEFGH');
    expect(cleanCardCode('ABCDEFG0')).toBeNull();
    expect(cleanCardCode('ABC')).toBeNull();
    expect(showCardCode('ABCDEFGH')).toBe('ABCD-EFGH');
  });
});
