import { jsonBody } from '../lib/api';
import { checkDiscount } from '../lib/bill';
import { billView } from '../lib/bill-view';
import { billOfVenue, setDiscount } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// PUT /api/floor/bills/:id/discount { percent } or { fixedMinor } (basis points / minor units),
// or {} to remove it: the owner or a manager gives a discount on an open bill, before the tip.
export const PUT = floorApi(async ({ request, params, db, venue, actor }) => {
  if (actor.role !== 'owner' && actor.role !== 'manager') throw new HttpError(403, 'notManager');
  const discount = checkDiscount(await jsonBody(request));
  if (!discount) throw new HttpError(400, 'discountBad');
  const id = Number(params.id);
  if (!(await setDiscount(db, venue.id, id, discount, actor.name)))
    throw new HttpError(409, 'billClosed');
  return { bill: billView((await billOfVenue(db, venue.id, id))!, venue) };
});
