import { forApps } from '../lib/takeaway-device';
import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody, ownerApi } from '../lib/api';
import { cancelRequest } from '../lib/takeaway-cancel-data';
import { takeawayList } from '../lib/takeaway-data';
import { tellGuestOfOrder } from '../lib/takeaway-mail-send';

// POST /api/app/takeaway/:id/cancel: the owner apps' twin of /api/floor/takeaway/:id/cancel.
export const POST = ownerApi(async ({ request, params, db, ctx, venue, user }) => {
  const body = await jsonBody(request);
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const refunded = await cancelRequest(db, venue, Number(params.id), body, user.displayName, day);
  // Only a cancelled order writes to its guest (once).
  await tellGuestOfOrder(db, venue, Number(params.id), ctx);
  return {
    refunded,
    orders: forApps(await takeawayList(db, venue.id), ctx, venue),
  };
});
