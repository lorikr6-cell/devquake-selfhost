import { describe, expect, it } from 'vitest';
import { planSplit, remainder } from './split';

const lines = [
  { id: 1, qty: 4, ready: 4, delivered: 3 },
  { id: 2, qty: 1, ready: 0, delivered: 0 },
];

describe('planSplit', () => {
  it('refuses an empty choice, a stranger line, a repeat and a bad quantity', () => {
    expect(planSplit(lines, [])).toEqual({ ok: false, error: 'splitEmpty' });
    expect(planSplit(lines, [{ id: 9, qty: 1 }])).toEqual({ ok: false, error: 'splitBad' });
    expect(
      planSplit(lines, [
        { id: 1, qty: 1 },
        { id: 1, qty: 1 },
      ]),
    ).toEqual({ ok: false, error: 'splitBad' });
    for (const qty of [0, 5, 1.5, -1]) {
      expect(planSplit(lines, [{ id: 1, qty }])).toEqual({ ok: false, error: 'splitBad' });
    }
  });

  it('divides a line and takes the brought items first', () => {
    const plan = planSplit(lines, [{ id: 1, qty: 2 }]);
    expect(plan).toEqual({
      ok: true,
      everything: false,
      parts: [{ lineId: 1, qty: 2, ready: 2, delivered: 2, whole: false }],
    });
    if (plan.ok) {
      expect(remainder(lines[0]!, plan.parts[0]!)).toEqual({
        id: 1,
        qty: 2,
        ready: 2,
        delivered: 1,
      });
    }
  });

  it('keeps the rest consistent for every split (brought never above the quantity)', () => {
    for (let qty = 1; qty <= 4; qty++) {
      const plan = planSplit(lines, [{ id: 1, qty }]);
      if (!plan.ok) throw new Error('plan');
      const part = plan.parts[0]!;
      const rest = remainder(lines[0]!, part);
      expect(part.delivered + rest.delivered).toBe(3);
      expect(part.ready + rest.ready).toBe(4);
      expect(rest.delivered).toBeLessThanOrEqual(rest.qty);
      expect(part.delivered).toBeLessThanOrEqual(part.qty);
    }
  });

  it('says when nothing stays on the bill', () => {
    const all = planSplit(lines, [
      { id: 1, qty: 4 },
      { id: 2, qty: 1 },
    ]);
    expect(all.ok && all.everything).toBe(true);
    const some = planSplit(lines, [{ id: 2, qty: 1 }]);
    expect(some.ok && some.everything).toBe(false);
  });
});
