import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { isIsoDate } from '../lib/dates';
import { floorApi } from '../lib/floor-api';
import { checkRecord } from '../lib/haccp';
import { checksOfDay, listPoints, pointById, recordCheck } from '../lib/haccp-data';
import { HttpError } from '../lib/http';

// GET /api/floor/hygiene?day=YYYY-MM-DD: the venue's points and the day's checks (any staff).
export const GET = floorApi(async ({ request, db, ctx, venue }) => {
  const raw = new URL(request.url).searchParams.get('day') ?? '';
  const day = isIsoDate(raw) ? raw : localDayOf(new Date(), ctx.timeZone || 'UTC');
  const [points, checks] = await Promise.all([
    listPoints(db, venue.id),
    checksOfDay(db, venue.id, day),
  ]);
  return { day, points, checks };
});

// POST /api/floor/hygiene { pointId, value?, note? } records a check of a point; without a pointId
// { supplier, value?, accepted?, note? } records a delivery. Always for today, by the person on
// the tablet. A temperature out of range needs a corrective action in the note.
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  const body = await jsonBody(request);
  const point =
    body.pointId === undefined || body.pointId === null
      ? null
      : await pointById(db, venue.id, Number(body.pointId));
  if (body.pointId !== undefined && body.pointId !== null && !point)
    throw new HttpError(404, 'notFound');
  const checked = checkRecord(point, body);
  if (!checked.ok) throw new HttpError(400, checked.error);
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  await recordCheck(db, venue.id, point, checked.value, actor.name, day);
  return { day, checks: await checksOfDay(db, venue.id, day) };
});
