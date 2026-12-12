import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { takeawayList } from '../lib/takeaway-data';

// GET /api/floor/takeaway: the takeaway and delivery orders (owner, managers and waiters; never kitchen or bar).
export const GET = floorApi(async ({ db, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  return { orders: await takeawayList(db, venue.id) };
});
