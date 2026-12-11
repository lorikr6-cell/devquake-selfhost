import { jsonBody, ownerApi } from '../lib/api';
import { categoriesExist, rulesOf, saveRules, zoneOf } from '../lib/happy-data';
import { checkRules } from '../lib/happy-hours';
import { HttpError } from '../lib/http';

// GET /api/venue/happy-hours and PUT { rules, timeZone }: the owner's happy hours (a timed percentage off the
// whole menu or one category) and the venue's IANA time zone they run in. PUT replaces all rules.
export const GET = ownerApi(async ({ db, venue }) => ({
  rules: await rulesOf(db, venue.id),
  timeZone: await zoneOf(db, venue.id),
}));

export const PUT = ownerApi(async ({ request, db, venue }) => {
  const body = (await jsonBody(request)) as { rules?: unknown; timeZone?: unknown };
  const checked = checkRules(body.rules, body.timeZone);
  if (!checked.ok) throw new HttpError(400, checked.error);
  if (!(await categoriesExist(db, venue.id, checked.rules))) throw new HttpError(400, 'happyBad');
  await saveRules(db, venue.id, checked.rules, checked.timeZone);
  return { rules: checked.rules, timeZone: checked.timeZone };
});
