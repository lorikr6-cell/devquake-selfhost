import { localDayOf } from '@devquake/plugin-sdk';
import { localDateTimeToUtc } from '@devquake/ui';
import { jsonBody } from '../lib/api';
import { checkTimes, monthOf } from '../lib/clock';
import { addEntry, hoursOf } from '../lib/clock-data';
import { floorApi, type FloorActor } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { todayIn } from '../lib/dates';

export const isManager = (actor: FloorActor) => actor.role === 'owner' || actor.role === 'manager';

/** The note of a typed shift: trimmed, at most 200 characters, empty is none. */
export const noteOf = (raw: unknown) =>
  String(raw ?? '')
    .trim()
    .slice(0, 200) || null;

/** A typed shift (the venue's local times) as UTC instants and the venue's day; throws the reason it is wrong. */
export function typedShift(body: Record<string, unknown>, timeZone: string) {
  const from = localDateTimeToUtc(String(body.in ?? ''), timeZone);
  const to = localDateTimeToUtc(String(body.out ?? ''), timeZone);
  const wrong = checkTimes(from, to, new Date());
  if (wrong || !from || !to) throw new HttpError(400, wrong ?? 'badTime');
  return { from, to, day: localDayOf(from, timeZone) };
}

// GET /api/floor/hours?month=YYYY-MM: the month's hours (a manager: everyone's; anyone else: their own).
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  const tz = ctx.timeZone || 'UTC';
  const month = monthOf(new URL(request.url).searchParams.get('month'), todayIn(tz));
  return hoursOf(db, venue.id, month, isManager(actor), actor.staffId);
});

// POST /api/floor/hours { staffId, in, out, note? } adds a shift that was not clocked (owner or manager);
// in and out are the venue's local date-times ("2026-12-10T08:00").
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const tz = ctx.timeZone || 'UTC';
  const body = await jsonBody(request);
  const shift = typedShift(body, tz);
  await addEntry(
    db,
    venue.id,
    Number(body.staffId),
    shift.from,
    shift.to,
    shift.day,
    noteOf(body.note),
    actor.name,
  );
  return hoursOf(db, venue.id, shift.day.slice(0, 7), true, actor.staffId);
});
