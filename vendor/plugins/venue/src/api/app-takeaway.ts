import { localeOf, translator } from '../i18n';
import { ownerApi } from '../lib/api';
import { markPaid, takeawayList } from '../lib/takeaway-data';

// GET /api/app/takeaway: the venue's takeaway and delivery orders (open ones first, then the finished ones of the last
// two days), for the owner's Windows and Linux apps (device sign-in). Moved on with PUT /api/app/takeaway/:id.
export const GET = ownerApi(async ({ db, ctx, venue }) => ({
  currency: venue.currency,
  decimals: venue.decimals,
  orders: markPaid(
    await takeawayList(db, venue.id),
    translator(localeOf(ctx), 'takeaway')('paidOnline'),
    translator(localeOf(ctx), 'takeaway')('takenOff'),
  ),
}));
