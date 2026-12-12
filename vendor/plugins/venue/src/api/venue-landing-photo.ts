import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { checkCaption, movePhoto, photosOf, removePhoto, setCaption } from '../lib/landing-photos';

// PUT /api/venue/landing-photos/:id { caption } changes a photo's caption, { move: 'earlier' | 'later' } moves it; DELETE removes the photo. Owner only.
export const PUT = ownerApi(async ({ request, params, db, venue }) => {
  const body = await jsonBody(request);
  if (body.move === 'earlier' || body.move === 'later') {
    await movePhoto(db, venue.id, Number(params.id), body.move);
    return { photos: await photosOf(db, venue.id) };
  }
  const caption = checkCaption(body.caption);
  if (caption === null) throw new HttpError(400, 'landingPhotoBad');
  await setCaption(db, venue.id, Number(params.id), caption);
  return { photos: await photosOf(db, venue.id) };
});

export const DELETE = ownerApi(async ({ params, db, venue }) => {
  await removePhoto(db, venue.id, Number(params.id));
  return { photos: await photosOf(db, venue.id) };
});
