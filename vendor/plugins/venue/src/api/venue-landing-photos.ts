import { jsonBody, ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { PHOTO_MAX_CHARS, addPhoto, checkCaption, photosOf } from '../lib/landing-photos';
import { checkLogo } from '../lib/receipt';

// POST /api/venue/landing-photos { photo, caption }: adds a photo to the venue page's gallery (a PNG, JPEG or WebP data
// address the browser made, at most PHOTO_MAX_CHARS, checked by its first bytes; at most 8 photos). Owner only.
export const POST = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const photo = checkLogo(body.photo, PHOTO_MAX_CHARS);
  const caption = checkCaption(body.caption);
  if (!photo || caption === null) throw new HttpError(400, 'landingPhotoBad');
  const id = await addPhoto(db, venue.id, photo, caption);
  if (id === null) throw new HttpError(409, 'landingPhotosFull');
  return { id, photos: await photosOf(db, venue.id) };
});
