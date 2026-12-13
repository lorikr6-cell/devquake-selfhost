import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { cancelRequest } from '../lib/takeaway-cancel-data';
import { forDevice } from '../lib/takeaway-device';
import { takeawayList } from '../lib/takeaway-data';
import { tellGuestOfOrder } from '../lib/takeaway-mail-send';

// POST /api/floor/takeaway/:id/cancel: { reason } cancels an accepted or ready order, or refunds a handed-over one;
// { retry: true } sends a card refund that is still due; { byHand: true } says it was made in Stripe. Owner,
// managers and waiters. `refunded` false: the card money is still to be given back.
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const body = await jsonBody(request);
  const refunded = await cancelRequest(db, venue, Number(params.id), body, actor.name, day);
  // Only a cancelled order writes to its guest (once).
  await tellGuestOfOrder(db, venue, Number(params.id), ctx);
  return { refunded, orders: forDevice(await takeawayList(db, venue.id), request, ctx, venue) };
});
