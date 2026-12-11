import { jsonBody } from '../lib/api';
import { todayIn } from '../lib/dates';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { weekOf } from '../lib/rota';
import { removeShift, updateShift } from '../lib/rota-data';
import { isManager } from './floor-hours';
import { rotaOf, typedPlan } from './floor-rota';

const idOf = (raw: string | undefined) => {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(404, 'notFound');
  return id;
};

// PUT /api/floor/rota/:id { day, start, end, note? } changes a planned shift (owner or manager).
export const PUT = floorApi(async ({ request, params, db, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const plan = typedPlan(await jsonBody(request));
  await updateShift(db, venue.id, idOf(params.id), plan.day, plan.start, plan.end, plan.note);
  return rotaOf(db, venue.id, weekOf(plan.day, plan.day), true);
});

// DELETE /api/floor/rota/:id?week=YYYY-MM-DD removes a planned shift (owner or manager).
export const DELETE = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  await removeShift(db, venue.id, idOf(params.id));
  const week = new URL(request.url).searchParams.get('week');
  return rotaOf(db, venue.id, weekOf(week, todayIn(ctx.timeZone || 'UTC')), true);
});
