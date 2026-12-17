import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody, ownerApi } from '../lib/api';
import { answerTarget, sendAnswer } from '../lib/booking-mail-data';
import { daysBetween } from '../lib/dates';
import { HttpError } from '../lib/http';
import {
  RESERVATION_STATUSES,
  checkReservationEdit,
  tableBusy,
  type ReservationStatus,
} from '../lib/reservations';
import {
  deleteReservation,
  reservationsOfDay,
  setReservationStatus,
  updateReservation,
} from '../lib/reservations-data';

// PUT /api/app/reservations/:id { status } (booked, seated, cancelled, no_show) or the booking's
// fields to change it; DELETE removes it. For the owner's Windows app.
export const PUT = ownerApi(async ({ request, params, db, venue, ctx }) => {
  const id = Number(params.id);
  const body = await jsonBody(request);
  if (body.status !== undefined) {
    if (!RESERVATION_STATUSES.includes(body.status as ReservationStatus))
      throw new HttpError(400, 'reservationBad');
    const before = await answerTarget(db, venue.id, id);
    if (!(await setReservationStatus(db, venue.id, id, body.status as ReservationStatus)))
      throw new HttpError(404, 'notFound');
    // Answering a guest's online request emails the guest, as on the floor (0.28.0).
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
  // A late correction of a past booking is allowed, so a past day is not refused; a day too far ahead is.
  const today = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const check = checkReservationEdit(body, today, daysBetween);
  if (!check.ok) throw new HttpError(400, check.error);
  const same = await reservationsOfDay(db, venue.id, check.value.day);
  if (
    tableBusy(
      same.map((r) => ({ id: r.id, time: r.time, tableId: r.tableId, status: r.status })),
      { id, time: check.value.time, tableId: check.value.tableId },
    )
  )
    throw new HttpError(409, 'tableHeld');
  if ((await updateReservation(db, venue.id, id, check.value)) !== 'ok')
    throw new HttpError(404, 'notFound');
});

export const DELETE = ownerApi(async ({ params, db, venue }) => {
  if (!(await deleteReservation(db, venue.id, Number(params.id))))
    throw new HttpError(404, 'notFound');
});
