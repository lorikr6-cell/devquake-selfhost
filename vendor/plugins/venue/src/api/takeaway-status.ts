import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { paidBy } from '../lib/takeaway';
import { takeawayByCode } from '../lib/takeaway-data';

// GET /api/takeaway-status/:code: the state of a guest's takeaway order (the random code is the key; an open route).
export const GET: PluginApiHandler = async (_request, { params, ctx }) => {
  const code = params.code ?? '';
  if (!ctx.db || !/^[a-zA-Z2-9]{12}$/.test(code)) return new Response(null, { status: 404 });
  const found = await takeawayByCode(ctx.db, code).catch(() => null);
  if (!found) return new Response(null, { status: 404 });
  return Response.json(
    {
      status: found.order.status,
      kind: found.order.kind,
      etaAt: found.order.etaAt,
      paidBy: paidBy(found.order),
      reason: found.order.cancelReason ?? null,
      moneyBack: found.order.moneyBack ?? null,
      removed: found.order.removed ?? [],
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};
