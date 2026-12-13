import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { takeawayList, takeawayOf } from '../lib/takeaway-data';
import { forDevice } from '../lib/takeaway-device';
import { pausedUntil } from '../lib/takeaway-pause';

// GET /api/floor/takeaway: the takeaway and delivery orders (owner, managers and waiters; never kitchen or bar),
// with the venue's usual preparation time (what the "ready in" field starts at).
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  return {
    orders: forDevice(
      await takeawayList(db, venue.id, new URL(request.url).searchParams.has('history')),
      request,
      ctx,
      venue,
    ),
    prepMinutes: (await takeawayOf(db, venue.id)).prepMinutes,
    pausedUntil: await pausedUntil(db, venue.id),
  };
});
