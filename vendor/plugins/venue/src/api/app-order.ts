import { jsonBody, ownerApi } from '../lib/api';
import { answerOrder, waitingOrders } from '../lib/guest-orders';
import { HttpError } from '../lib/http';

// PUT /api/app/orders/:id { confirm: boolean }: the owner confirms a guest's order (it goes onto the
// table's bill and to the kitchen and bar, like /api/floor/orders/:id) or refuses it. Items that ran
// short meanwhile are left out and named in `skipped`.
export const PUT = ownerApi(async ({ request, params, db, venue, user }) => {
  const confirm = (await jsonBody(request)).confirm === true;
  const result = await answerOrder(db, venue.id, Number(params.id), confirm, {
    name: user.displayName,
    staffId: null,
  });
  if (!result) throw new HttpError(409, 'orderAnswered');
  return { orders: await waitingOrders(db, venue.id), skipped: result.skipped };
});
