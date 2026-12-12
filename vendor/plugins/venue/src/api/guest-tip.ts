import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { jsonBody } from '../lib/api';
import { BILL_CODE } from '../lib/bill';
import { keysOf } from '../lib/card-payments-data';
import { venueById } from '../lib/data';
import { billByCode } from '../lib/floor';
import { secretKeyFrom } from '../lib/secret-box';
import { startTipCheckout, tipOfferFor } from '../lib/tip-data';
import { checkTipAmount } from '../lib/tip-later';

// POST /api/guest-tip/:code { amountMinor }: a guest leaves a tip by card on their phone after the bill was paid
// (24 hours, Venue 0.74.0). The bill's code is the key; the amount must be inside what the venue offers (its choices
// or a free amount up to the bill's items). Answers { url } (Stripe's hosted page). The tip is counted only by
// Stripe's signed webhook (stripe-webhook.ts). Origin checked; one session at a time, 5 per bill, one per 20 seconds.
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
  const key = secretKeyFrom();
  const offer = await tipOfferFor(ctx.db, venue, bill, key !== null);
  if (!key || !offer) return fail('tipOff', 409);
  const amount = checkTipAmount((await jsonBody(request)).amountMinor, offer);
  if (amount === null) return fail('tipBad', 400);
  const keys = await keysOf(ctx.db, venue.id, key);
  if (!keys) return fail('cardPayOff', 409);
  const result = await startTipCheckout(ctx.db, venue, bill, amount, keys, ctx.baseUrl);
  if (!result.ok) return fail(result.error, result.error === 'cardPayWait' ? 429 : 409);
  return Response.json({ url: result.url }, { headers: { 'Cache-Control': 'no-store' } });
};
