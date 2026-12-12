import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody, ownerApi } from '../lib/api';
import { checkClosing } from '../lib/closing';
import { dayReport, recentClosings, saveClosing } from '../lib/closing-data';
import { isIsoDate } from '../lib/dates';
import { HttpError } from '../lib/http';

// The daily closing for the owner's Windows app (device sign-in, ADR 0067; format 1), the same
// as /api/floor/closing for the website and the tablets.
// GET /api/app/closing?day=YYYY-MM-DD: the day's takings and its closing, and the recent ones.
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const raw = new URL(request.url).searchParams.get('day') ?? '';
  const day = isIsoDate(raw) ? raw : localDayOf(new Date(), ctx.timeZone || 'UTC');
  const [report, recent] = await Promise.all([
    dayReport(db, venue.id, day, ctx.timeZone || 'UTC'),
    recentClosings(db, venue.id),
  ]);
  return { format: 1, currency: venue.currency, decimals: venue.decimals, report, recent };
});

// POST { day, floatMinor, countedMinor, note }: counts the drawer and closes the day (again
// replaces it).
export const POST = ownerApi(async ({ request, db, venue, user, ctx }) => {
  const body = await jsonBody(request);
  const today = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const day = isIsoDate(body.day) ? body.day : today;
  if (day > today) throw new HttpError(400, 'closingBad');
  const input = checkClosing(body);
  if (!input) throw new HttpError(400, 'closingBad');
  const closing = await saveClosing(db, venue.id, day, user.displayName, input);
  return { closing, report: await dayReport(db, venue.id, day, ctx.timeZone || 'UTC') };
});
