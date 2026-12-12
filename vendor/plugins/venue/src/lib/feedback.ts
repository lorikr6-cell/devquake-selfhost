// Guests' feedback and star ratings (migration 0042), the rules without the database (tested).

/** The comment's longest length (characters). */
export const COMMENT_MAX = 1000;
/** A table may send one at most this often, and a venue this many an hour (nobody is identified, so these cap abuse). */
export const TABLE_WAIT_MINUTES = 30;
export const VENUE_PER_HOUR = 40;
/** Feedback is kept this long (the scheduled run deletes older). */
export const FEEDBACK_KEEP_DAYS = 400;

export type FeedbackCheck =
  | { ok: true; rating: number; comment: string | null }
  | { ok: false; error: 'feedbackRating' | 'feedbackEmpty' };

/** A rating from 1 to 5 whole stars is required; the comment is optional, trimmed and cut to its limit. */
export function checkFeedback(rawRating: unknown, rawComment: unknown): FeedbackCheck {
  const rating = typeof rawRating === 'number' ? rawRating : Number(rawRating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false, error: 'feedbackRating' };
  const text =
    typeof rawComment === 'string'
      ? rawComment
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
          .trim()
          .slice(0, COMMENT_MAX)
      : '';
  return { ok: true, rating, comment: text.length > 0 ? text : null };
}

export interface FeedbackStats {
  count: number;
  /** The mean of the ratings, one decimal (0 when there are none). */
  average: number;
  /** How many of 1, 2, 3, 4 and 5 stars. */
  stars: [number, number, number, number, number];
}

/** The numbers over a list of ratings. */
export function summarize(ratings: readonly number[]): FeedbackStats {
  const stars: FeedbackStats['stars'] = [0, 0, 0, 0, 0];
  let sum = 0;
  let count = 0;
  for (const r of ratings) {
    if (!Number.isInteger(r) || r < 1 || r > 5) continue;
    stars[r - 1]! += 1;
    sum += r;
    count += 1;
  }
  return { count, average: count ? Math.round((sum / count) * 10) / 10 : 0, stars };
}
