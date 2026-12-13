import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { parsePrice } from '../lib/model';
import { priceUnit } from '../lib/reports';
import { saveUnitCost } from '../lib/reports-data';
import { ingredientsOf } from '../lib/stock';

// PUT /api/venue/stock-price/:id { price }: what one kilogram, litre or piece of an ingredient costs (empty: unknown).
export const PUT = ownerApi(async ({ request, params, db, venue }) => {
  const body = await jsonBody(request);
  const ingredient = (await ingredientsOf(db, venue.id)).find((i) => i.id === Number(params.id));
  if (!ingredient) throw new HttpError(404, 'notFound');
  const typed = String(body.price ?? '').trim();
  const price = typed === '' ? null : parsePrice(typed, venue.decimals);
  if (typed !== '' && price === null) throw new HttpError(400, 'price');
  const cost = price === null ? null : price / priceUnit(ingredient.unit).factor;
  if (!(await saveUnitCost(db, venue.id, ingredient.id, cost)))
    throw new HttpError(503, 'unavailable');
  return { ok: true };
});
