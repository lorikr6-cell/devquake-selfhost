import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkLanding, checkNotice } from '../lib/landing';
import { setNotice } from '../lib/landing-notice';
import { saveLanding } from '../lib/landing-data';

// PUT /api/venue/landing { theme, accent, tagline, about, showMenu, showHours, showRating, address, phone, email,
// links: [{ label, url, icon }] }: the owner's choices for the public page /v/<slug> (the on/off switch is
// /api/venue/landing-on). Links must be https.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const check = checkLanding(body);
  if (!check.ok) throw new HttpError(400, 'landingBad');
  await saveLanding(db, venue.id, check.value);
  // The notice (migration 0045) is saved when the form sends it.
  const notice = checkNotice(body);
  if (notice) await setNotice(db, venue.id, notice);
  return { ok: true };
});
