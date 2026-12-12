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
      rewardBp: 0,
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

describe('checkLoyalty reward percentage', () => {
  const base = { on: true, stamps: 10, reward: 'x' };
  it('takes the percentage in basis points, from 0 to 100 %', () => {
    expect(checkLoyalty({ ...base, rewardBp: 1500 })?.rewardBp).toBe(1500);
    expect(checkLoyalty({ ...base, rewardBp: 10000 })?.rewardBp).toBe(10000);
    expect(checkLoyalty({ ...base, rewardBp: 0 })?.rewardBp).toBe(0);
  });
  it('keeps the stored percentage when the request leaves it out', () => {
    expect(checkLoyalty(base, 2000)?.rewardBp).toBe(2000);
    expect(checkLoyalty({ ...base, rewardBp: 0 }, 2000)?.rewardBp).toBe(0);
  });
  it('refuses fractions, negatives, more than 100 % and strings', () => {
    for (const bad of [-1, 10001, 12.5, '1000'])
      expect(checkLoyalty({ ...base, rewardBp: bad })).toBeNull();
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
