import { describe, expect, it } from 'vitest';
import { refundTenders, tendersOf } from './tenders';

const paid = { gift: 1000, card: 500, other: 0, cash: 700 };

describe('tendersOf', () => {
  it('keeps the amounts per method', () => {
    expect(
      tendersOf({ payment: 'cash', gross: 2200, gift: 1000, cash: 700, card: 500, other: 0 }),
    ).toEqual(paid);
  });

  it('falls back to the one method of an older bill', () => {
    expect(
      tendersOf({ payment: 'card', gross: 900, gift: 100, cash: 0, card: 0, other: 0 }),
    ).toEqual({ gift: 100, card: 800, other: 0, cash: 0 });
  });

  it('a bill a gift card paid in full has no money', () => {
    expect(
      tendersOf({ payment: 'cash', gross: 900, gift: 900, cash: 0, card: 0, other: 0 }),
    ).toEqual({ gift: 900, card: 0, other: 0, cash: 0 });
  });
});

describe('refundTenders', () => {
  it('gives the gift card back first, then card, then cash', () => {
    expect(refundTenders(paid, 0, 1200).back).toEqual({ gift: 1000, card: 200, other: 0, cash: 0 });
  });

  it('goes on where the refund before stopped', () => {
    const second = refundTenders(paid, 1200, 1000);
    expect(second.back).toEqual({ gift: 0, card: 300, other: 0, cash: 700 });
    expect(second.left).toEqual({ gift: 0, card: 0, other: 0, cash: 0 });
  });

  it('refunds one after another add up to the whole', () => {
    const totals = { gift: 0, card: 0, other: 0, cash: 0 };
    let already = 0;
    for (const amount of [333, 800, 1067]) {
      const { back } = refundTenders(paid, already, amount);
      for (const k of ['gift', 'card', 'other', 'cash'] as const) totals[k] += back[k];
      already += amount;
    }
    expect(totals).toEqual(paid);
  });

  it('hands the part of a cancelled gift card back in cash', () => {
    expect(refundTenders(paid, 0, 1000, true).back).toEqual({
      gift: 0,
      card: 0,
      other: 0,
      cash: 1000,
    });
  });
});
