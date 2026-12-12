import { jsonBody } from '../lib/api';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { STATUSES, type TakeawayStatus } from '../lib/takeaway';
import { moveTakeaway, takeawayList } from '../lib/takeaway-data';

// PUT /api/floor/takeaway/:id { status }: accept or refuse a waiting order, then mark it ready, then done.
export const PUT = floorApi(async ({ request, params, db, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  const to = body.status;
  if (!STATUSES.includes(to as TakeawayStatus)) throw new HttpError(400, 'takeawayBad');
  const moved = await moveTakeaway(
    db,
    venue.id,
    Number(params.id),
    to as TakeawayStatus,
    actor.name,
    Number(body.minutes) || undefined,
  );
  if (!moved) throw new HttpError(409, 'takeawayAnswered');
  return { orders: await takeawayList(db, venue.id) };
});
