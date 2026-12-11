import { jsonBody, ownerApi } from '../lib/api';
import { setCoursesOn } from '../lib/data';
import { HttpError } from '../lib/http';

// PUT /api/venue/courses { on }: the owner switches courses on or off (the switch saves itself, rule 13).
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  if (typeof body.on !== 'boolean') throw new HttpError(400, 'generic');
  await setCoursesOn(db, venue.id, body.on);
  return { on: body.on };
});
