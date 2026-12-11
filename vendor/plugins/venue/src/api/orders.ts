import { jsonBody } from '../lib/api';
import { managerApi } from '../lib/manager-api';
import { orderLinesInput } from '../lib/purchasing';
import { createOrder, ordersOf, suppliersOf } from '../lib/purchasing-data';

// POST /api/orders { supplierId, level?: 'daily' | 'weekly', lines?, note? } makes a draft order:
// empty ({ empty: true }: the person adds the lines by hand), from the given lines, or from what the supplier delivers that is below the level (owner's).
export const POST = managerApi(async ({ request, db, venue, user }) => {
  const body = await jsonBody(request);
  const note =
    String(body.note ?? '')
      .trim()
      .slice(0, 300) || null;
  await createOrder(db, venue.id, Number(body.supplierId), user.displayName, {
    empty: body.empty === true,
    lines: body.lines === undefined ? undefined : orderLinesInput(body.lines),
    level: body.level === 'weekly' ? 'weekly' : 'daily',
    note,
  });
  return { suppliers: await suppliersOf(db, venue.id), orders: await ordersOf(db, venue.id) };
});
