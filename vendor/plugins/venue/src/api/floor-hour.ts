import { jsonBody } from '../lib/api';
import { monthOf } from '../lib/clock';
import { hoursOf, removeEntry, updateEntry } from '../lib/clock-data';
import { todayIn } from '../lib/dates';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { isManager, noteOf, typedShift } from './floor-hours';

const idOf = (raw: string | undefined) => {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(404, 'notFound');
  return id;
};

// PUT /api/floor/hours/:id { in, out, note?, month? } corrects an entry (owner or manager): it also clears "to fix".
export const PUT = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const body = await jsonBody(request);
  const tz = ctx.timeZone || 'UTC';
  const shift = typedShift(body, tz);
  await updateEntry(
    db,
    venue.id,
    idOf(params.id),
    shift.from,
    shift.to,
    shift.day,
    noteOf(body.note),
    actor.name,
  );
  return hoursOf(db, venue.id, monthOf(body.month, todayIn(tz)), true, actor.staffId);
});

// DELETE /api/floor/hours/:id?month=YYYY-MM removes an entry (owner or manager).
export const DELETE = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  await removeEntry(db, venue.id, idOf(params.id));
  const tz = ctx.timeZone || 'UTC';
  const month = monthOf(new URL(request.url).searchParams.get('month'), todayIn(tz));
  return hoursOf(db, venue.id, month, true, actor.staffId);
});
