import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { billView } from '../lib/bill-view';
import { billOfVenue, giveLoyaltyReward } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// POST /api/floor/bills/:id/reward { code }: a full loyalty card's reward becomes the venue's percentage
// discount on this open bill and the card's stamps come off (owner, manager, waiter; not kitchen or bar).
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (actor.role === 'kitchen' || actor.role === 'bar') throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  const id = Number(params.id);
  const result = await giveLoyaltyReward(
    db,
    venue.id,
    id,
    typeof body.code === 'string' ? body.code : '',
    actor.name,
    localDayOf(new Date(), ctx.timeZone || 'UTC'),
  );
  if (result !== true) {
    const status = result === 'loyaltyBad' ? 404 : result === 'rewardNoDiscount' ? 400 : 409;
    throw new HttpError(status, result);
  }
  return { bill: billView((await billOfVenue(db, venue.id, id))!, venue) };
});
