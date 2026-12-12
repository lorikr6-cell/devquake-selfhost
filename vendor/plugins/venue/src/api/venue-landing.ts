import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkLanding } from '../lib/landing';
import { saveLanding } from '../lib/landing-data';

// PUT /api/venue/landing { theme, accent, tagline, about, showMenu, showHours, showRating, address, phone, email,
// links: [{ label, url, icon }] }: the owner's choices for the public page /v/<slug> (the on/off switch is
// /api/venue/landing-on). Links must be https.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const check = checkLanding(await jsonBody(request));
  if (!check.ok) throw new HttpError(400, 'landingBad');
  await saveLanding(db, venue.id, check.value);
  return { ok: true };
});
