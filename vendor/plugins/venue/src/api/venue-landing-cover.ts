import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { COVER_MAX_CHARS } from '../lib/landing';
import { setCover } from '../lib/landing-cover';
import { checkLogo } from '../lib/receipt';

// PUT /api/venue/landing-cover { cover }: the banner picture of the venue page (a PNG, JPEG or WebP data address the
// browser made, at most COVER_MAX_CHARS; null removes it). Checked by its first bytes. Owner only.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const cover = body.cover === null ? null : checkLogo(body.cover, COVER_MAX_CHARS);
  if (body.cover !== null && cover === null) throw new HttpError(400, 'landingCoverBad');
  await setCover(db, venue.id, cover);
  return { saved: cover !== null };
});
