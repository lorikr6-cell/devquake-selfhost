import { ownerApi } from '../lib/api';
import { giftSummary, listCards } from '../lib/gift-data';

// The gift cards for the owner's Windows and Linux apps (device sign-in): the newest 200 cards (or those whose
// code starts with `q`) and what is still owed on the cards that have money left. Selling and paying with a
// card stay at the till; cancelling is DELETE /api/app/gift-cards/:id.
// GET /api/app/gift-cards?q=
export const GET = ownerApi(async ({ request, db, venue }) => {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  const [cards, summary] = await Promise.all([
    listCards(db, venue.id, q.slice(0, 20)),
    giftSummary(db, venue.id),
  ]);
  return { format: 1, cards, ...summary };
});
