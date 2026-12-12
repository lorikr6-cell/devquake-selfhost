import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody, ownerApi } from '../lib/api';
import { checkSale } from '../lib/gift-cards';
import { giftSummary, listCards, sellCard } from '../lib/gift-data';
import { HttpError } from '../lib/http';

// The gift cards for the owner's Windows and Linux apps (device sign-in): the newest 200 cards (or those whose
// code starts with `q`) and what is still owed on the cards that have money left. Selling and paying with a
// card stay at the till; cancelling is DELETE /api/app/gift-cards/:id; selling is POST (below).
// GET /api/app/gift-cards?q=
export const GET = ownerApi(async ({ request, db, venue }) => {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  const [cards, summary] = await Promise.all([
    listCards(db, venue.id, q.slice(0, 20)),
    giftSummary(db, venue.id),
  ]);
  return { format: 1, cards, ...summary };
});

// POST /api/app/gift-cards { amountMinor, payment }: sells a card as the till does (the same checks); what it took in
// goes into the day's drawer numbers. The answer carries the new card with its code, to hand over.
export const POST = ownerApi(async ({ request, db, venue, user, ctx }) => {
  const body = await jsonBody(request);
  const sale = checkSale(body.amountMinor, body.payment);
  if (!sale.ok) throw new HttpError(400, sale.error);
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const card = await sellCard(db, venue.id, sale.amount, sale.payment, user.displayName, day);
  if (!card) throw new HttpError(503, 'generic');
  return { card };
});
