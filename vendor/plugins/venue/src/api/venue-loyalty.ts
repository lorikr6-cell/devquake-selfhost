import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkLoyalty } from '../lib/loyalty';
import { loyaltyOf, setLoyalty } from '../lib/loyalty-data';

// PUT /api/venue/loyalty { on, stamps, minMinor, reward, rewardBp? }: the stamp card programme (owner only).
// A request without `rewardBp` (the Windows and Linux apps) keeps the percentage that is stored.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const checked = checkLoyalty(await jsonBody(request), (await loyaltyOf(db, venue.id)).rewardBp);
  if (!checked) throw new HttpError(400, 'loyaltySettings');
  await setLoyalty(db, venue.id, checked);
  return checked;
});
