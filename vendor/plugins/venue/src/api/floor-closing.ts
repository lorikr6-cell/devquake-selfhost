import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { checkClosing } from '../lib/closing';
import { dayReport, recentClosings, saveClosing } from '../lib/closing-data';
import { isIsoDate } from '../lib/dates';
import { floorApi, type FloorActor } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// The daily closing, for the owner and for a manager on a tablet (never other staff).
const mayClose = (actor: FloorActor) => actor.role === 'owner' || actor.role === 'manager';

// GET /api/floor/closing?day=YYYY-MM-DD: the day's takings and its closing; POST { day,
// floatMinor, countedMinor, note }: counts the drawer and closes the day (again replaces it).
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayClose(actor)) throw new HttpError(403, 'notManager');
  const raw = new URL(request.url).searchParams.get('day') ?? '';
  const day = isIsoDate(raw) ? raw : localDayOf(new Date(), ctx.timeZone || 'UTC');
  const [report, recent] = await Promise.all([
    dayReport(db, venue.id, day, ctx.timeZone || 'UTC'),
    recentClosings(db, venue.id),
  ]);
  return { report, recent };
});

export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayClose(actor)) throw new HttpError(403, 'notManager');
  const body = await jsonBody(request);
  const today = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const day = isIsoDate(body.day) ? body.day : today;
  // A day that has not happened yet cannot be closed.
  if (day > today) throw new HttpError(400, 'closingBad');
  const input = checkClosing(body);
  if (!input) throw new HttpError(400, 'closingBad');
  const closing = await saveClosing(db, venue.id, day, actor.name, input);
  return { closing, report: await dayReport(db, venue.id, day, ctx.timeZone || 'UTC') };
});
