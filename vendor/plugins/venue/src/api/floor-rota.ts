import { jsonBody } from '../lib/api';
import { todayIn, isIsoDate } from '../lib/dates';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { checkShift, plannedTotals, weekDays, weekOf } from '../lib/rota';
import { addShift, copyPreviousWeek, shiftsBetween } from '../lib/rota-data';
import { isManager, noteOf } from './floor-hours';

/** The week's rota as the tablet shows it. */
export async function rotaOf(
  db: Parameters<typeof shiftsBetween>[0],
  venueId: number,
  monday: string,
  manager: boolean,
) {
  const days = weekDays(monday);
  const shifts = await shiftsBetween(db, venueId, monday, days[6]!);
  const staff = manager
    ? (
        await db.query<{ id: number; name: string }>(
          'SELECT id, name FROM staff WHERE venue_id = ? AND active = 1 ORDER BY name',
          [venueId],
        )
      ).map((r) => ({ id: Number(r.id), name: r.name }))
    : [];
  return { week: monday, days, shifts, totals: plannedTotals(shifts), staff };
}

// GET /api/floor/rota?week=YYYY-MM-DD: the week's rota (any staff on the tablet and the owner).
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  const monday = weekOf(
    new URL(request.url).searchParams.get('week'),
    todayIn(ctx.timeZone || 'UTC'),
  );
  return rotaOf(db, venue.id, monday, isManager(actor));
});

/** A typed shift's day, times and note, checked; throws the reason it is wrong. */
export function typedPlan(body: Record<string, unknown>) {
  const day = String(body.day ?? '');
  const start = String(body.start ?? '');
  const end = String(body.end ?? '');
  if (!isIsoDate(day)) throw new HttpError(400, 'badTime');
  const wrong = checkShift(start, end);
  if (wrong) throw new HttpError(400, wrong);
  return { day, start, end, note: noteOf(body.note)?.slice(0, 120) ?? null };
}

// POST /api/floor/rota { staffId, day, start, end, note? } plans a shift (owner or manager); with
// { copyWeek: 'YYYY-MM-DD' } it copies the week before onto that (empty) week instead.
export const POST = floorApi(async ({ request, db, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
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
