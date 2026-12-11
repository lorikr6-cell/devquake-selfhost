import { jsonBody } from '../lib/api';
import { managerApi } from '../lib/manager-api';
import { HttpError } from '../lib/http';
import { idList, supplierInput } from '../lib/purchasing';
import { ordersOf, removeSupplier, suppliersOf, updateSupplier } from '../lib/purchasing-data';

// PUT /api/suppliers/:id changes a supplier and the ingredients it delivers; DELETE removes it
// (its orders stay, with its name).
export const PUT = managerApi(async ({ request, params, db, venue }) => {
  const body = await jsonBody(request);
  const ok = await updateSupplier(
    db,
    venue.id,
    Number(params.id),
    supplierInput(body),
    idList(body.ingredientIds),
  );
  if (!ok) throw new HttpError(404, 'notFound');
  return { suppliers: await suppliersOf(db, venue.id), orders: await ordersOf(db, venue.id) };
});

export const DELETE = managerApi(async ({ params, db, venue }) => {
  if (!(await removeSupplier(db, venue.id, Number(params.id))))
    throw new HttpError(404, 'notFound');
  return { suppliers: await suppliersOf(db, venue.id), orders: await ordersOf(db, venue.id) };
});
