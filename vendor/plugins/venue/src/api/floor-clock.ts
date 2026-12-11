import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { clockIn, clockOut, onShiftNow, openEntryOf } from '../lib/clock-data';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

const state = async (
  db: Parameters<typeof onShiftNow>[0],
  venueId: number,
  staffId: number | null,
) => ({
  me: staffId === null ? null : await openEntryOf(db, venueId, staffId),
  onShift: await onShiftNow(db, venueId),
});

// GET /api/floor/clock: whether the person on the tablet is on shift, and who is on shift now (any staff).
export const GET = floorApi(async ({ db, venue, actor }) => state(db, venue.id, actor.staffId));

// POST /api/floor/clock { action: 'in' | 'out' } clocks the person on the tablet in or out. The owner
// has no staff entry, so cannot clock.
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  const body = await jsonBody(request);
  if (actor.staffId === null) throw new HttpError(400, 'notStaff');
  const now = new Date();
  if (body.action === 'in')
    await clockIn(
      db,
      venue.id,
      { id: actor.staffId, name: actor.name },
      localDayOf(now, ctx.timeZone || 'UTC'),
      now,
    );
  else if (body.action === 'out') await clockOut(db, venue.id, actor.staffId, now);
  else throw new HttpError(400, 'generic');
  return state(db, venue.id, actor.staffId);
});
