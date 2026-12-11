import { jsonBody, ownerApi } from '../lib/api';
import { todayIn } from '../lib/dates';
import { HttpError } from '../lib/http';
import { weekOf } from '../lib/rota';
import { removeShift, updateShift } from '../lib/rota-data';
import { rotaOf, typedPlan } from './floor-rota';

const idOf = (raw: string | undefined) => {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(404, 'notFound');
  return id;
};

// PUT /api/app/rota/:id { day, start, end, note? } changes a planned shift (owner's apps).
export const PUT = ownerApi(async ({ request, params, db, venue }) => {
  const plan = typedPlan(await jsonBody(request));
  await updateShift(db, venue.id, idOf(params.id), plan.day, plan.start, plan.end, plan.note);
  return rotaOf(db, venue.id, weekOf(plan.day, plan.day), true);
});

// DELETE /api/app/rota/:id?week=YYYY-MM-DD removes a planned shift.
export const DELETE = ownerApi(async ({ request, params, db, venue, ctx }) => {
  await removeShift(db, venue.id, idOf(params.id));
  const week = new URL(request.url).searchParams.get('week');
  return rotaOf(db, venue.id, weekOf(week, todayIn(ctx.timeZone || 'UTC')), true);
});
