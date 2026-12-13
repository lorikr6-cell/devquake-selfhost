import { describe, expect, it } from 'vitest';
import { REFUND_MARK, isRefundLine, splitVoids } from './refunds';

describe('refunds among the voided lines', () => {
  it('tells a refund from a void and strips the mark', () => {
    expect(isRefundLine(`${REFUND_MARK}Out of milk`)).toBe(true);
    expect(isRefundLine('Dropped on the floor')).toBe(false);
    const out = splitVoids([
      { reason: 'Dropped', amount: 300 },
      { reason: `${REFUND_MARK}Out of milk`, amount: 500 },
      { reason: `${REFUND_MARK}Wrong order`, amount: 200 },
    ]);
    expect(out.voided).toBe(300);
    expect(out.refunded).toBe(700);
    expect(out.refunds.map((r) => r.reason)).toEqual(['Out of milk', 'Wrong order']);
  });
});
