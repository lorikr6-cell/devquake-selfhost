import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { jsonBody } from '../lib/api';
import { BILL_CODE, billTotals } from '../lib/bill';
import { keysOf } from '../lib/card-payments-data';
import { venueById } from '../lib/data';
import { billByCode } from '../lib/floor';
import { startPartCheckout } from '../lib/part-pay-data';
import { secretKeyFrom } from '../lib/secret-box';
import { cardPayAvailable } from '../lib/stripe-data';

// POST /api/guest-pay-part/:code { amountMinor } or { items: { <line id>: quantity } }: a guest pays only their share of the open bill by card through
// the venue's OWN Stripe account (ADR 0119, migration 0039). The amount is the guest's request, checked here
// against what is still unpaid (never more, never below Stripe's smallest charge). Answers { url } or { error }.
// The share counts only when Stripe's signed webhook confirms it; the bill closes when the shares reach its
// total. With `items` the amount is worked out here from the chosen lines (the tip and a discount shared in
// proportion) and those quantities are held for the guest (migration 0041). Origin checked; one session per bill every few seconds, at most 30 per bill (startPartCheckout).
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
  const body = await jsonBody(request);
  const result = await startPartCheckout(
    ctx.db,
    venue,
    bill.id,
    body.amountMinor,
    keys,
    ctx.baseUrl,
    fetch,
    body.items,
  );
  if (!result.ok)
    return fail(
      result.error,
      result.error === 'cardPayWait' ? 429 : result.error === 'partBad' ? 400 : 409,
    );
  return Response.json({ url: result.url }, { headers: { 'Cache-Control': 'no-store' } });
};
