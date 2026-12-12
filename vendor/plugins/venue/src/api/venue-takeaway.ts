import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { parsePrice } from '../lib/model';
import { checkSettings } from '../lib/takeaway';
import { saveTakeaway } from '../lib/takeaway-data';

// PUT /api/venue/takeaway { pickupOn, deliveryOn, min, prepMinutes, deliveryNote }: the owner's takeaway settings.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const s = checkSettings(await jsonBody(request), (v) => parsePrice(v, venue.decimals));
  if (!s) throw new HttpError(400, 'takeawayBad');
  await saveTakeaway(db, venue.id, s);
  return s;
});
