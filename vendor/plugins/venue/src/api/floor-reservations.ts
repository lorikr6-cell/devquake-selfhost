import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { daysBetween, isIsoDate } from '../lib/dates';
import { listTables } from '../lib/floor';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { checkReservation, tableBusy } from '../lib/reservations';
import { addReservation, reservationsOfDay } from '../lib/reservations-data';

// GET /api/floor/reservations?day=YYYY-MM-DD: the day's bookings and the venue's tables.
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const raw = new URL(request.url).searchParams.get('day') ?? '';
  const day = isIsoDate(raw) ? raw : localDayOf(new Date(), ctx.timeZone || 'UTC');
  const [reservations, tables] = await Promise.all([
    reservationsOfDay(db, venue.id, day),
    listTables(db, venue.id),
  ]);
  return { day, reservations, tables: tables.map((t) => ({ id: t.id, name: t.name })) };
});

// POST /api/floor/reservations { day, time, partySize, guestName, phone?, note?, tableId? }
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const today = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const check = checkReservation(await jsonBody(request), today, daysBetween);
  if (!check.ok) throw new HttpError(400, check.error);
  const same = await reservationsOfDay(db, venue.id, check.value.day);
  if (
    tableBusy(
      same.map((r) => ({ id: r.id, time: r.time, tableId: r.tableId, status: r.status })),
      { id: null, time: check.value.time, tableId: check.value.tableId },
    )
  )
    throw new HttpError(409, 'tableHeld');
  if ((await addReservation(db, venue.id, check.value, actor.name)) === 'noTable')
    throw new HttpError(404, 'notFound');
  return { reservations: await reservationsOfDay(db, venue.id, check.value.day) };
});
