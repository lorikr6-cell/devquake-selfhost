import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { cancelTakeaway, cleanReason, refundOrder } from '../lib/takeaway-cancel-data';
import { forDevice } from '../lib/takeaway-device';
import { takeawayList } from '../lib/takeaway-data';

// POST /api/floor/takeaway/:id/cancel: { reason } cancels an accepted or ready order, or refunds a handed-over one;
// { retry: true } sends a card refund that is still due; { byHand: true } says it was made in Stripe. Owner,
// managers and waiters. `refunded` false: the card money is still to be given back.
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  const id = Number(params.id);
  let refunded = true;
  if (body.retry === true || body.byHand === true) {
    refunded = await refundOrder(db, venue, id, body.byHand === true);
  } else {
    const reason = cleanReason(body.reason);
    if (!reason) throw new HttpError(400, 'takeawayReason');
    const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
    const done = await cancelTakeaway(db, venue, id, reason, actor.name, day);
    if (!done) throw new HttpError(409, 'takeawayAnswered');
    if (done.moneyBack === 'due') refunded = await refundOrder(db, venue, id);
  }
  return { refunded, orders: forDevice(await takeawayList(db, venue.id), request, ctx) };
});
