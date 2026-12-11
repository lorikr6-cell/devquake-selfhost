import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { setLogo } from '../lib/logo-data';
import { checkLogo } from '../lib/receipt';

// PUT /api/venue/logo { logo }: the picture printed at the top of the payment note (a small PNG, JPEG or WebP data
// address the browser made; null removes it). Owner only.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const logo = body.logo === null ? null : checkLogo(body.logo);
  if (body.logo !== null && logo === null) throw new HttpError(400, 'logoBad');
  await setLogo(db, venue.id, logo);
  return { saved: logo !== null };
});
