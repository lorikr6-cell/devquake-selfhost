import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { BOOKING_CODE } from '../lib/booking';
import { cancelByCode } from '../lib/booking-data';
import { todayIn } from '../lib/dates';

// POST /api/booking/:code { action: 'cancel' }: the guest cancels their own booking (its code is the
// key; an open route). Only a request or an accepted booking that is still to come can be cancelled.
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (status: number, key: string) =>
    Response.json({ error: t(`errors.${key}`), code: key }, { status });
  if (request.headers.get('origin') !== ctx.baseUrl) return fail(403, 'crossSite');
  const code = params.code ?? '';
  if (!ctx.db || !BOOKING_CODE.test(code)) return fail(404, 'notFound');
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action !== 'cancel') return fail(400, 'generic');
  if (!(await cancelByCode(ctx.db, code, todayIn(ctx.timeZone || 'UTC'))))
    return fail(409, 'bookingFinal');
  return Response.json({ status: 'cancelled' }, { headers: { 'Cache-Control': 'no-store' } });
};
