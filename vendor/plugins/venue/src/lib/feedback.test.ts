import { describe, expect, it } from 'vitest';
import { COMMENT_MAX, checkFeedback, summarize } from './feedback';

describe('feedback rules', () => {
  it('needs a rating of 1 to 5 whole stars', () => {
    for (const bad of [0, 6, 2.5, 'x', null, undefined, NaN])
      expect(checkFeedback(bad, 'ok')).toEqual({ ok: false, error: 'feedbackRating' });
    expect(checkFeedback(5, '')).toEqual({ ok: true, rating: 5, comment: null });
    expect(checkFeedback('3', 'Nice')).toEqual({ ok: true, rating: 3, comment: 'Nice' });
  });

  it('trims the comment, drops control characters and cuts it to its limit', () => {
    const r = checkFeedback(4, `  hello\u0000 world\u0007  `);
    expect(r).toEqual({ ok: true, rating: 4, comment: 'hello world' });
    const long = checkFeedback(4, 'a'.repeat(COMMENT_MAX + 50));
    expect(long.ok && long.comment?.length).toBe(COMMENT_MAX);
    expect(checkFeedback(4, '   ')).toEqual({ ok: true, rating: 4, comment: null });
    expect(checkFeedback(4, 12)).toEqual({ ok: true, rating: 4, comment: null });
  });

  it('works out the average to one decimal and the star counts', () => {
    expect(summarize([])).toEqual({ count: 0, average: 0, stars: [0, 0, 0, 0, 0] });
    expect(summarize([5, 4, 4, 1, 9, 0])).toEqual({
      count: 4,
      average: 3.5,
      stars: [1, 0, 0, 2, 1],
    });
    expect(summarize([5, 5, 4]).average).toBe(4.7);
  });
});
