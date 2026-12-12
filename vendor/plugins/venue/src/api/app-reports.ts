import { ownerApi } from '../lib/api';
import { todayIn } from '../lib/dates';
import { salesDays, topItems } from '../lib/floor';
import { payLink, supportAmount } from '../lib/support';
import { onlineCardOfMonth } from '../lib/stripe-data';
import { supportOf } from '../lib/support-data';

// GET /api/app/reports?month=YYYY-MM: a month's takings by day and its best-selling items (and the
// voluntary support share for DevQuake when it is on), as the website's reports show them (the owner's Windows app). Defaults to this month.
export const GET = ownerApi(async ({ request, db, venue, ctx }) => {
  const raw = new URL(request.url).searchParams.get('month') ?? '';
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw)
    ? raw
    : todayIn(ctx.timeZone || 'UTC').slice(0, 7);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const [days, items, share] = await Promise.all([
    salesDays(db, venue.id, `${month}-01`, `${month}-${String(last).padStart(2, '0')}`),
    topItems(db, venue.id, month, month),
    supportOf(db, venue.id),
  ]);
  // The voluntary support share for DevQuake at the share set now (ADR 0119), only when it is on (0.65.0).
  const netMinor = days.reduce((a, d) => a + d.net, 0);
  const amountMinor = supportAmount(netMinor, share.bp);
  const url = (await ctx.settings?.value('supportUrl').catch(() => null)) ?? null;
  const support =
    share.bp > 0
      ? {
          bp: share.bp,
          netMinor,
          amountMinor,
          payUrl:
            amountMinor > 0 ? payLink(url, amountMinor, venue.decimals, venue.currency) : null,
        }
      : null;
  // Online card payments of the month (0.71.0, additive).
  const onlineCard = await onlineCardOfMonth(db, venue.id, month, ctx.timeZone || 'UTC');
  return {
    month,
    currency: venue.currency,
    decimals: venue.decimals,
    days,
    items,
    support,
    onlineCard,
  };
});
