import { jsonBody } from '../lib/api';
import { billView } from '../lib/bill-view';
import { billOfVenue, moveBill } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// POST /api/floor/bills/:id/move { tableId }: the guests moved to another table (one with no
// open bill). The bill, its waiter and its guest code stay the same.
export const POST = floorApi(async ({ request, params, db, venue }) => {
  const tableId = Number((await jsonBody(request)).tableId);
  const id = Number(params.id);
  const result = await moveBill(db, venue.id, id, tableId);
  if (result === 'notFound') throw new HttpError(404, 'notFound');
  if (result === 'billClosed') throw new HttpError(409, 'billClosed');
  if (result === 'tableTaken') throw new HttpError(409, 'tableTaken');
  return { bill: billView((await billOfVenue(db, venue.id, id))!, venue) };
});
