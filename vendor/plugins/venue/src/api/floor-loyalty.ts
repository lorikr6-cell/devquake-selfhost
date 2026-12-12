import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { createCard, listCards, loyaltyOf } from '../lib/loyalty-data';
import { isManager } from './floor-hours';

// GET /api/floor/loyalty?q=: the venue's stamp cards, newest first (owner or manager), `q` = the start of a code.
export const GET = floorApi(async ({ request, db, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const q = new URL(request.url).searchParams.get('q') ?? '';
  return { cards: await listCards(db, venue.id, q.slice(0, 20)) };
});

// POST /api/floor/loyalty {}: a new empty card for a guest (owner, manager or waiter); its code is handed over.
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (actor.role === 'kitchen' || actor.role === 'bar') throw new HttpError(403, 'notWaiter');
  await jsonBody(request).catch(() => ({}));
  if (!(await loyaltyOf(db, venue.id)).on) throw new HttpError(409, 'loyaltyOff');
  const card = await createCard(
    db,
    venue.id,
    actor.name,
    localDayOf(new Date(), ctx.timeZone || 'UTC'),
  );
  if (!card) throw new HttpError(503, 'generic');
  return { card, guestPath: `/l/${venue.slug}/${card.code}` };
});
