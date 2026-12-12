import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { BILL_CODE } from '../lib/bill';
import { cardPayAvailable, startCheckout } from '../lib/stripe-data';
import { keysOf } from '../lib/card-payments-data';
import { venueById } from '../lib/data';
import { billByCode } from '../lib/floor';
import { billTotals } from '../lib/bill';
import { secretKeyFrom } from '../lib/secret-box';

// POST /api/guest-pay/:code: the guests pay their bill by card on their phone through the venue's OWN Stripe
// account (ADR 0119). The bill's code is the key; the body is empty: the amount is always worked out here from
// the bill. Answers { url } (Stripe's hosted page) or { error }. The bill is closed only by Stripe's signed
// webhook (stripe-webhook.ts), never by this route. Origin checked; one session per bill at a time, at most
// 10 per bill, one every 20 seconds (startCheckout).
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (key: string, status: number) =>
    Response.json({ error: t(`errors.${key}` as never) }, { status });
  if (!ctx.db) return fail('unavailable', 503);
  if (request.headers.get('origin') !== ctx.baseUrl) return fail('crossSite', 403);
  const code = params.code ?? '';
  const bill = BILL_CODE.test(code) ? await billByCode(ctx.db, code) : null;
  const venue = bill ? await venueById(ctx.db, bill.venueId) : null;
  if (!bill || !venue) return fail('billGone', 404);
  if (bill.status !== 'open') return fail('billClosed', 409);
  const key = secretKeyFrom();
  const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
  if (!key || !(await cardPayAvailable(ctx.db, venue, total, true))) return fail('cardPayOff', 409);
  const keys = await keysOf(ctx.db, venue.id, key);
  if (!keys) return fail('cardPayOff', 409);
  const result = await startCheckout(ctx.db, venue, bill.id, keys, ctx.baseUrl);
  if (!result.ok) return fail(result.error, result.error === 'cardPayWait' ? 429 : 409);
  return Response.json({ url: result.url }, { headers: { 'Cache-Control': 'no-store' } });
};
