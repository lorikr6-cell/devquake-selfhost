import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { answerTarget, sendAnswer } from '../lib/booking-mail-data';
import { daysBetween } from '../lib/dates';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import {
  RESERVATION_STATUSES,
  checkReservation,
  tableBusy,
  type ReservationStatus,
} from '../lib/reservations';
import {
  deleteReservation,
  reservationsOfDay,
  setReservationStatus,
  updateReservation,
} from '../lib/reservations-data';

// PUT /api/floor/reservations/:id { status } (booked, seated, cancelled, no_show) or the booking's
// fields to change it; DELETE removes it.
export const PUT = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const id = Number(params.id);
  const body = await jsonBody(request);
  if (body.status !== undefined) {
    if (!RESERVATION_STATUSES.includes(body.status as ReservationStatus))
      throw new HttpError(400, 'reservationBad');
    const before = await answerTarget(db, venue.id, id);
    if (!(await setReservationStatus(db, venue.id, id, body.status as ReservationStatus)))
      throw new HttpError(404, 'notFound');
    // The guest's request is answered by email (accepted or declined), once, with the venue's own text.
    if (before && (body.status === 'booked' || body.status === 'declined'))
      return {
        mail: await sendAnswer(
          db,
          ctx,
          venue,
          id,
          before,
          body.status === 'booked' ? 'accepted' : 'declined',
        ),
      };
    return;
  }
  const today = localDayOf(new Date(), ctx.timeZone || 'UTC');
  // Changing a booking keeps its day if it is already past (a late correction), else it is checked
  // like a new one.
  const check = checkReservation(body, '2000-01-01', daysBetween);
  if (!check.ok) throw new HttpError(400, check.error);
  if (check.value.day >= today && daysBetween(today, check.value.day) > 366)
    throw new HttpError(400, 'reservationFar');
  const same = await reservationsOfDay(db, venue.id, check.value.day);
  if (
    tableBusy(
      same.map((r) => ({ id: r.id, time: r.time, tableId: r.tableId, status: r.status })),
      { id, time: check.value.time, tableId: check.value.tableId },
    )
  )
    throw new HttpError(409, 'tableHeld');
  const result = await updateReservation(db, venue.id, id, check.value);
  if (result !== 'ok') throw new HttpError(404, 'notFound');
});

export const DELETE = floorApi(async ({ params, db, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  if (!(await deleteReservation(db, venue.id, Number(params.id))))
    throw new HttpError(404, 'notFound');
});
