import { ownerApi } from '../lib/api';
import { todayIn } from '../lib/dates';
import { payLink } from '../lib/support';
import { supportAmounts, supportOf } from '../lib/support-data';

// GET /api/app/support: the voluntary support share (ADR 0119), what it comes to for the current and
// the last period, and the link to pay it on PayPal (the admin setting `supportUrl`, null when not
// set), for the owner's Windows and Linux apps (device sign-in). Saved with PUT /api/venue/support.
export const GET = ownerApi(async ({ db, venue, ctx }) => {
  const settings = await supportOf(db, venue.id);
  const amounts = await supportAmounts(db, venue.id, settings, todayIn(ctx.timeZone || 'UTC'));
  const url = (await ctx.settings?.value('supportUrl').catch(() => null)) ?? null;
  const link = (amountMinor: number) => payLink(url, amountMinor, venue.decimals, venue.currency);
  return {
    format: 1,
    currency: venue.currency,
    decimals: venue.decimals,
    settings,
    current: { ...amounts.current, payUrl: link(amounts.current.amountMinor) },
    last: { ...amounts.last, payUrl: link(amounts.last.amountMinor) },
  };
});
