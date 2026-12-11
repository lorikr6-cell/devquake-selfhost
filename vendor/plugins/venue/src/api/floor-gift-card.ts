import { floorApi } from '../lib/floor-api';
import { cleanCode } from '../lib/gift-cards';
import { cardByCode, voidCard } from '../lib/gift-data';
import { HttpError } from '../lib/http';
import { isManager } from './floor-hours';

// GET /api/floor/gift-cards/:code: a card's balance, for the waiter at the till (owner, manager, waiter).
export const GET = floorApi(async ({ params, db, venue, actor }) => {
  if (actor.role === 'kitchen' || actor.role === 'bar') throw new HttpError(403, 'notWaiter');
  const code = cleanCode(params.code);
  const card = code ? await cardByCode(db, venue.id, code) : null;
  if (!card || card.voided) throw new HttpError(404, 'giftBad');
  return { balance: card.balance };
});

// DELETE /api/floor/gift-cards/:id cancels a card; what was left on it is gone (owner or manager).
export const DELETE = floorApi(async ({ params, db, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const id = Number(params.code);
  if (!Number.isSafeInteger(id) || id <= 0 || !(await voidCard(db, venue.id, id)))
    throw new HttpError(404, 'notFound');
  return { ok: true };
});
