import { jsonBody, ownerApi } from '../lib/api';
import { weekHoursInput } from '../lib/availability';
import { setWeekHours, weekHoursOf } from '../lib/hours-data';
import { HttpError } from '../lib/http';

// GET /api/venue/hours and PUT { week }: the owner's opening hours, seven entries (Monday first), each
// null for closed or { opens, closes } as "HH:MM". Online booking offers times only inside them.
export const GET = ownerApi(async ({ db, venue }) => ({ week: await weekHoursOf(db, venue.id) }));

export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = (await jsonBody(request)) as { week?: unknown };
  const week = weekHoursInput(body?.week);
  if (!week) throw new HttpError(400, 'generic');
  await setWeekHours(db, venue.id, week);
  return { week };
});
