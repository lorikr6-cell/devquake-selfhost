import { jsonBody, ownerApi } from '../lib/api';
import { mailTextInput } from '../lib/booking-mail';
import { mailTextsOf, setMailTexts } from '../lib/booking-mail-data';
import { HttpError } from '../lib/http';

// GET /api/venue/booking-mail and PUT { accept, decline }: the owner's own text for the email a guest gets
// when a booking request is accepted or declined; empty gives back the friendly default.
export const GET = ownerApi(async ({ db, venue }) => mailTextsOf(db, venue.id));

export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  const accept = mailTextInput(body.accept);
  const decline = mailTextInput(body.decline);
  if (accept === undefined || decline === undefined) throw new HttpError(400, 'bookingMailText');
  await setMailTexts(db, venue.id, { accept, decline });
  return { accept, decline };
});
