import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { TABLE_CODE } from '../lib/bill';
import { checkFeedback } from '../lib/feedback';
import { addFeedback } from '../lib/feedback-data';
import { tableByCode } from '../lib/floor';

// POST /api/guest-feedback/:code { rating: 1-5, comment?, website? }: a guest at a table (its sticker's code is the
// key; no account, nothing about the guest is kept) rates the visit and may leave a comment for the owner. A hidden
// `website` field catches simple bots; one per table per 30 minutes and 40 per venue an hour.
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  if (request.headers.get('origin') !== ctx.baseUrl)
    return Response.json({ error: t('errors.crossSite') }, { status: 403 });
  const code = params.code ?? '';
  if (!ctx.db || !TABLE_CODE.test(code))
    return Response.json({ error: t('errors.notFound') }, { status: 404 });
  const table = await tableByCode(ctx.db, code);
  if (!table) return Response.json({ error: t('errors.notFound') }, { status: 404 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: t('errors.generic') }, { status: 400 });
  // A bot that fills the hidden field is answered as if it worked, and nothing is stored.
  if (typeof body.website === 'string' && body.website.trim() !== '')
    return Response.json({ ok: true });
  const check = checkFeedback(body.rating, body.comment);
  if (!check.ok) return Response.json({ error: t(`errors.${check.error}`) }, { status: 400 });
  const result = await addFeedback(
    ctx.db,
    table.venueId,
    { id: table.id, name: table.name },
    check.rating,
    check.comment,
  ).catch(() => null);
  if (result === 'tooSoon')
    return Response.json({ error: t('errors.feedbackTooSoon') }, { status: 429 });
  if (result === 'busy') return Response.json({ error: t('errors.feedbackBusy') }, { status: 429 });
  if (result !== 'ok') return Response.json({ error: t('errors.generic') }, { status: 503 });
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
};
