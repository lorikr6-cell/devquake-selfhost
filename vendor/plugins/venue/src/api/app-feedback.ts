import { ownerApi } from '../lib/api';
import { feedbackList, feedbackStats } from '../lib/feedback-data';

// GET /api/app/feedback: what guests sent from their table's menu page, for the owner's Windows and Linux apps (device
// sign-in): the average rating, the count, the stars and the newest 200 feedbacks (rating, comment, table's name, UTC
// time). No names: nothing about the guest is kept.
export const GET = ownerApi(async ({ db, venue }) => {
  const [stats, list] = await Promise.all([
    feedbackStats(db, venue.id),
    feedbackList(db, venue.id),
  ]);
  return {
    format: 1,
    average: stats.average,
    count: stats.count,
    lastWeek: stats.lastWeek,
    stars: stats.stars,
    feedback: list.map((f) => ({
      rating: f.rating,
      comment: f.comment,
      tableName: f.tableName,
      at: f.createdAt.toISOString(),
    })),
  };
});
