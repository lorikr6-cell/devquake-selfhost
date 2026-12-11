import { jsonBody, ownerApi } from '../lib/api';
import { isIsoDate, todayIn } from '../lib/dates';
import { HttpError } from '../lib/http';
import { weekOf } from '../lib/rota';
import { addShift, copyPreviousWeek } from '../lib/rota-data';
import { rotaOf, typedPlan } from './floor-rota';

// The weekly rota for the owner's Windows and Linux apps (device sign-in), like /api/floor/rota
// (the owner is always a manager there).
// GET /api/app/rota?week=YYYY-MM-DD: the week's shifts, the hours planned per person and the staff.
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const monday = weekOf(
    new URL(request.url).searchParams.get('week'),
    todayIn(ctx.timeZone || 'UTC'),
  );
  return rotaOf(db, venue.id, monday, true);
});

// POST { staffId, day, start, end, note? } plans a shift; { copyWeek: 'YYYY-MM-DD' } copies the
// week before onto that (empty) week.
export const POST = ownerApi(async ({ request, db, venue }) => {
  const body = await jsonBody(request);
  if (typeof body.copyWeek === 'string') {
    if (!isIsoDate(body.copyWeek)) throw new HttpError(400, 'badTime');
    const monday = weekOf(body.copyWeek, body.copyWeek);
    await copyPreviousWeek(db, venue.id, monday);
    return rotaOf(db, venue.id, monday, true);
  }
  const plan = typedPlan(body);
  await addShift(db, venue.id, Number(body.staffId), plan.day, plan.start, plan.end, plan.note);
  return rotaOf(db, venue.id, weekOf(plan.day, plan.day), true);
});
