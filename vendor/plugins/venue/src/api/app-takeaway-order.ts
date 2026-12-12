import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { STATUSES, type TakeawayStatus } from '../lib/takeaway';
import { moveTakeaway, takeawayList } from '../lib/takeaway-data';

// PUT /api/app/takeaway/:id { status }: the owner accepts or refuses a waiting order, then marks it ready and handed
// over (the same moves as /api/floor/takeaway/:id).
export const PUT = ownerApi(async ({ request, params, db, venue, user }) => {
  const body = await jsonBody(request);
  const to = body.status;
  if (!STATUSES.includes(to as TakeawayStatus)) throw new HttpError(400, 'takeawayBad');
  const moved = await moveTakeaway(
    db,
    venue.id,
    Number(params.id),
    to as TakeawayStatus,
    user.displayName,
    Number(body.minutes) || undefined,
  );
  if (!moved) throw new HttpError(409, 'takeawayAnswered');
  return { orders: await takeawayList(db, venue.id) };
});
