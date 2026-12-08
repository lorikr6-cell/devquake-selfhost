import { localDayOf } from '@devquake/plugin-sdk';
import { ownerApi } from '../lib/api';
import { isIsoDate } from '../lib/dates';
import { todayStatus } from '../lib/haccp';
import { checksOfDay, listPoints } from '../lib/haccp-data';

// The hygiene logs for the owner's Windows app (device sign-in; format 1): the venue's points,
// the day's checks and what is still due. Recording is done on the tablets (/api/floor/hygiene);
// the owner reads here and sets the points up. The inspector's printout is on the website.
// GET /api/app/hygiene?day=YYYY-MM-DD
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const raw = new URL(request.url).searchParams.get('day') ?? '';
  const day = isIsoDate(raw) ? raw : localDayOf(new Date(), ctx.timeZone || 'UTC');
  const [points, checks] = await Promise.all([
    listPoints(db, venue.id),
    checksOfDay(db, venue.id, day),
  ]);
  return { format: 1, day, points, checks, status: todayStatus(points, checks) };
});
