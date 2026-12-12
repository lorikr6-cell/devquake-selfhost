import { ownerApi } from '../lib/api';
import { waitingOrders } from '../lib/guest-orders';

// GET /api/app/orders: the guests' orders waiting for an answer (oldest first), for the owner's
// Windows and Linux apps (device sign-in). Answered with PUT /api/app/orders/:id.
export const GET = ownerApi(async ({ db, venue }) => ({
  currency: venue.currency,
  decimals: venue.decimals,
  orders: await waitingOrders(db, venue.id),
}));
