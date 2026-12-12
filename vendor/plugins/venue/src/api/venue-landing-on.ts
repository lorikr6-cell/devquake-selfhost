import { jsonBody, ownerApi } from '../lib/api';
import { setLandingEnabled } from '../lib/landing-data';

// PUT /api/venue/landing-on { on }: puts the public page online or takes it down (saves itself, rule 13).
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const on = (await jsonBody(request)).on === true;
  await setLandingEnabled(db, venue.id, on);
  return { on };
});
