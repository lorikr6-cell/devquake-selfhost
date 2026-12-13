import { localDayOf } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { jsonBody, ownerApi } from '../lib/api';
import { cancelRequest } from '../lib/takeaway-cancel-data';
import { markPaid, takeawayList } from '../lib/takeaway-data';

// POST /api/app/takeaway/:id/cancel: the owner apps' twin of /api/floor/takeaway/:id/cancel.
export const POST = ownerApi(async ({ request, params, db, ctx, venue, user }) => {
  const body = await jsonBody(request);
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const refunded = await cancelRequest(db, venue, Number(params.id), body, user.displayName, day);
  return {
    refunded,
    orders: markPaid(
      await takeawayList(db, venue.id),
      translator(localeOf(ctx), 'takeaway')('paidOnline'),
      translator(localeOf(ctx), 'takeaway')('takenOff'),
    ),
  };
});
