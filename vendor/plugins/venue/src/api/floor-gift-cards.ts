import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { floorApi } from '../lib/floor-api';
import { checkSale } from '../lib/gift-cards';
import { listCards, sellCard } from '../lib/gift-data';
import { HttpError } from '../lib/http';
import { isManager } from './floor-hours';

// GET /api/floor/gift-cards?q=: the venue's cards, newest first (owner or manager), `q` = the start of a code.
export const GET = floorApi(async ({ request, db, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const q = new URL(request.url).searchParams.get('q') ?? '';
  return { cards: await listCards(db, venue.id, q.slice(0, 20)) };
});

// POST /api/floor/gift-cards { amountMinor, payment }: sells a card (owner, manager or waiter); the answer
// carries the new code, which is shown once to hand over. What it took in goes into the day's drawer numbers.
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (actor.role === 'kitchen' || actor.role === 'bar') throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  const sale = checkSale(body.amountMinor, body.payment);
  if (!sale.ok) throw new HttpError(400, sale.error);
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const card = await sellCard(db, venue.id, sale.amount, sale.payment, actor.name, day);
  if (!card) throw new HttpError(503, 'generic');
  return { card };
});
