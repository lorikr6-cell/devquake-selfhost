import { afterMove } from '../lib/takeaway-handover';
import { jsonBody } from '../lib/api';
import { forDevice } from '../lib/takeaway-device';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { STATUSES, type TakeawayStatus } from '../lib/takeaway';
import { moveTakeaway, takeawayList } from '../lib/takeaway-data';

// PUT /api/floor/takeaway/:id { status }: accept or refuse a waiting order, then mark it ready, then done.
export const PUT = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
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
  // Paid when ordering: handing it over puts it on its paid bill, so nobody asks for the money again.
  await afterMove(db, venue, moved, actor.name, ctx);
  return { orders: forDevice(await takeawayList(db, venue.id), request, ctx, venue) };
});
