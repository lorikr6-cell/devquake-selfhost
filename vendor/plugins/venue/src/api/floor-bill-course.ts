import { floorApi, mayBook } from '../lib/floor-api';
import { fireNextCourse } from '../lib/floor';
import { HttpError } from '../lib/http';

// POST /api/floor/bills/:id/course: the waiter sends the next course of the open bill to the kitchen and bar
// (the lowest course with held lines). Owner, managers and waiters; never kitchen or bar staff.
export const POST = floorApi(async ({ params, db, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  if (!venue.coursesOn) throw new HttpError(409, 'noCourse');
  const sent = await fireNextCourse(db, venue.id, Number(params.id));
  if (sent === null) throw new HttpError(409, 'noCourse');
  return { course: sent };
});
