import { ownerApi } from '../lib/api';
import { monthOf, monthRange } from '../lib/clock';
import { todayIn } from '../lib/dates';
import { NO_LOYALTY } from '../lib/loyalty';
import { loyaltyOf, loyaltyTotals } from '../lib/loyalty-data';

// The loyalty stamp cards for the owner's Windows and Linux apps (device sign-in): the settings and the month's
// cards made, stamps given and rewards given. The settings are saved with PUT /api/venue/loyalty (same owner API as
// the website). GET /api/app/loyalty?month=YYYY-MM
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const month = monthOf(
    new URL(request.url).searchParams.get('month'),
    todayIn(ctx.timeZone || 'UTC'),
  );
  const { from, to } = monthRange(month);
  const [settings, totals] = await Promise.all([
    loyaltyOf(db, venue.id).catch(() => NO_LOYALTY),
    loyaltyTotals(db, venue.id, from, to),
  ]);
  return { format: 1, month, settings, totals: totals ?? { cards: 0, stamps: 0, rewards: 0 } };
});
