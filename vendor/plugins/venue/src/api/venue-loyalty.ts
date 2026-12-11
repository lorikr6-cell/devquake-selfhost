import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkLoyalty } from '../lib/loyalty';
import { setLoyalty } from '../lib/loyalty-data';

// PUT /api/venue/loyalty { on, stamps, minMinor, reward }: the stamp card programme (owner only).
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const checked = checkLoyalty(await jsonBody(request));
  if (!checked) throw new HttpError(400, 'loyaltySettings');
  await setLoyalty(db, venue.id, checked);
  return checked;
});
