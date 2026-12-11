import { jsonBody, ownerApi } from '../lib/api';
import { bookingSettingsInput } from '../lib/booking';
import { setBooking } from '../lib/data';
import { HttpError } from '../lib/http';

// PUT /api/venue/booking { online?, maxParty?, daysAhead?, noticeHours? }: the owner's online-booking
// settings (the switch saves itself, rule 13; the limits come with a Save button).
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const next = bookingSettingsInput(await jsonBody(request), venue.booking);
  if (!next) throw new HttpError(400, 'generic');
  await setBooking(db, venue.id, next);
  return next;
});
