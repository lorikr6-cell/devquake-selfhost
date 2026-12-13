import { jsonBody } from '../lib/api';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { PAUSE_CHOICES, pausedUntil, pauseUntil, savePause } from '../lib/takeaway-pause';

// PUT /api/floor/takeaway-pause { pause: '30' | '60' | 'tomorrow' | 'off' }: stop or resume new takeaway and delivery
// orders (owner, managers and waiters).
export const PUT = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  const choice = PAUSE_CHOICES.find((c) => c === body.pause);
  if (!choice) throw new HttpError(400, 'takeawayBad');
  await savePause(db, venue.id, pauseUntil(choice, new Date(), ctx.timeZone || 'UTC'));
  return { pausedUntil: await pausedUntil(db, venue.id) };
});
