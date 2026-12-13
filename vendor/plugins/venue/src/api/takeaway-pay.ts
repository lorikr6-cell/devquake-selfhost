import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { keysOf } from '../lib/card-payments-data';
import { venueById } from '../lib/data';
import { secretKeyFrom } from '../lib/secret-box';
import { takeawayByCode } from '../lib/takeaway-data';
import { startTakeawayPay } from '../lib/takeaway-pay-data';

// POST /api/takeaway-pay/:code: Stripe's payment page for a guest's takeaway order (the random code is the key; an
// open route, the Origin must be this site). The body is empty: the amount is the stored order's total.
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (status: number, key: string) =>
    Response.json({ error: t(`errors.${key}`), code: key }, { status });
  if (request.headers.get('origin') !== ctx.baseUrl) return fail(403, 'crossSite');
  const code = params.code ?? '';
  const secret = secretKeyFrom();
  if (!ctx.db || !secret || !/^[a-zA-Z2-9]{12}$/.test(code)) return fail(404, 'takeawayNoCard');
  const found = await takeawayByCode(ctx.db, code).catch(() => null);
  const venue = found ? await venueById(ctx.db, found.venueId) : null;
  const keys = venue ? await keysOf(ctx.db, venue.id, secret) : null;
  if (!venue || !keys) return fail(404, 'takeawayNoCard');
  const started = await startTakeawayPay(ctx.db, venue, code, keys.apiKey, ctx.baseUrl);
  if (!started.ok)
    return fail(409, started.error === 'cardPayNotNow' ? 'takeawayNoCard' : started.error);
  return Response.json({ url: started.url }, { headers: { 'Cache-Control': 'no-store' } });
};
