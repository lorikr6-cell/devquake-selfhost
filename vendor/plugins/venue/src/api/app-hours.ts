import { monthOf } from '../lib/clock';
import { hoursOf } from '../lib/clock-data';
import { ownerApi } from '../lib/api';
import { todayIn } from '../lib/dates';

// The month's worked and planned hours of everyone, for the owner's Windows and Linux apps (device
// sign-in), like /api/floor/hours for a manager. Read-only: clocking and corrections stay on the
// tablets and the website.
// GET /api/app/hours?month=YYYY-MM
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const month = monthOf(
    new URL(request.url).searchParams.get('month'),
    todayIn(ctx.timeZone || 'UTC'),
  );
  return hoursOf(db, venue.id, month, true, null);
});
