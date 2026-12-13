import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { parsePrice } from '../lib/model';
import { cardMinimum } from '../lib/stripe';
import { checkSettings, minimumOrder, ONLINE_PAYS } from '../lib/takeaway';
import { saveTakeaway } from '../lib/takeaway-data';
import { saveLater } from '../lib/takeaway-later';
import { onlinePayOf, saveOnlinePay } from '../lib/takeaway-pay-data';

// PUT /api/venue/takeaway { pickupOn, deliveryOn, min, prepMinutes, deliveryNote }: the owner's takeaway settings.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const s = checkSettings(body, (v) => parsePrice(v, venue.decimals));
  if (!s) throw new HttpError(400, 'takeawayBad');
  // With card payment when ordering the minimum is never below what a card can be charged.
  const chosen = ONLINE_PAYS.find((p) => p === body.onlinePay) ?? (await onlinePayOf(db, venue.id));
  s.minMinor = minimumOrder(s.minMinor, chosen, cardMinimum(venue.currency, venue.decimals));
  await saveTakeaway(db, venue.id, s);
  // Left out: the stored choice stays.
  const pay = ONLINE_PAYS.find((p) => p === body.onlinePay);
  if (pay && !(await saveOnlinePay(db, venue.id, pay)) && pay !== 'off')
    throw new HttpError(503, 'unavailable');
  // Left out: the stored choice stays.
  if (typeof body.laterOn === 'boolean') {
    if (!(await saveLater(db, venue.id, body.laterOn)) && body.laterOn)
      throw new HttpError(503, 'unavailable');
  }
  return s;
});
