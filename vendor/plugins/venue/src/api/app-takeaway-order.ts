import { localeOf, translator } from '../i18n';
import { afterMove } from '../lib/takeaway-handover';
import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { STATUSES, type TakeawayStatus } from '../lib/takeaway';
import { markPaid, moveTakeaway, takeawayList } from '../lib/takeaway-data';

// PUT /api/app/takeaway/:id { status }: the owner accepts or refuses a waiting order, then marks it ready and handed
// over (the same moves as /api/floor/takeaway/:id).
export const PUT = ownerApi(async ({ request, params, db, ctx, venue, user }) => {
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
  // Paid when ordering: handing it over puts it on its paid bill, so nobody asks for the money again.
  await afterMove(db, venue, moved, user.displayName, ctx);
  return {
    orders: markPaid(
      await takeawayList(db, venue.id),
      translator(localeOf(ctx), 'takeaway')('paidOnline'),
      translator(localeOf(ctx), 'takeaway')('takenOff'),
    ),
  };
});
