import { jsonBody } from '../lib/api';
import { managerApi } from '../lib/manager-api';
import { ordersOf, suppliersOf, createSupplier } from '../lib/purchasing-data';
import { idList, supplierInput } from '../lib/purchasing';

// GET /api/suppliers: the suppliers and orders (the page reloads them when it opens, so a page
// restored from the browser's history is never out of date). POST /api/suppliers { name, phone?, email?, note?, ingredientIds? } adds a supplier (owner's).
export const POST = managerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  await createSupplier(db, venue.id, supplierInput(body), idList(body.ingredientIds));
  return { suppliers: await suppliersOf(db, venue.id), orders: await ordersOf(db, venue.id) };
});

export const GET = managerApi(async ({ db, venue }) => ({
  suppliers: await suppliersOf(db, venue.id),
  orders: await ordersOf(db, venue.id),
}));
