import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkSupport } from '../lib/support';
import { setSupport } from '../lib/support-data';

// PUT /api/venue/support { bp, period, agree }: the owner's voluntary support share for DevQuake
// (ADR 0119; owner only, also with the apps' device sign-in). `bp` 0 switches it off. Nothing is
// taken automatically: Settings and the apps only show the amount and a link.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const checked = checkSupport(await jsonBody(request));
  if (!checked) throw new HttpError(400, 'supportSettings');
  await setSupport(db, venue.id, checked);
  return checked;
});
