import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { takeawayList, takeawayOf } from '../lib/takeaway-data';

// GET /api/floor/takeaway: the takeaway and delivery orders (owner, managers and waiters; never kitchen or bar),
// with the venue's usual preparation time (what the "ready in" field starts at).
export const GET = floorApi(async ({ db, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  return {
    orders: await takeawayList(db, venue.id),
    prepMinutes: (await takeawayOf(db, venue.id)).prepMinutes,
  };
});
