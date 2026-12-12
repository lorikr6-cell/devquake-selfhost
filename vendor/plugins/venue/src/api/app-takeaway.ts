import { ownerApi } from '../lib/api';
import { takeawayList } from '../lib/takeaway-data';

// GET /api/app/takeaway: the venue's takeaway and delivery orders (open ones first, then the finished ones of the last
// two days), for the owner's Windows and Linux apps (device sign-in). Moved on with PUT /api/app/takeaway/:id.
export const GET = ownerApi(async ({ db, venue }) => ({
  currency: venue.currency,
  decimals: venue.decimals,
  orders: await takeawayList(db, venue.id),
}));
