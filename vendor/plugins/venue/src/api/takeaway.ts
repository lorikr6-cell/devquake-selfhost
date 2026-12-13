import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { pushCall } from '../lib/calls';
import { menuOf, venueBySlug } from '../lib/data';
import { closedDemo } from '../lib/demo-access';
import { checkOrder } from '../lib/guest-orders';
import { formatMinor } from '../lib/model';
import { pushPhones } from '../lib/phones';
import { checkContact, meetsMinimum, offersAny } from '../lib/takeaway';
import { placeTakeaway, takeawayOf } from '../lib/takeaway-data';

// POST /api/takeaway/:slug { kind, name, phone, address?, note?, items: [{ itemId, qty, note }], website? }: a guest's
// takeaway or delivery order from the venue page (an open route: no account; the Origin must be this site). It waits
// as `waiting` until the staff accept it; the guest pays when it is handed over. A filled hidden `website` field is a
// bot (answered as success, stored nowhere). Limits per venue, per hour and per phone number keep one venue from
// being flooded. The answer holds the code of the guest's status page.
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (status: number, key: string) =>
    Response.json({ error: t(`errors.${key}`), code: key }, { status });
  if (request.headers.get('origin') !== ctx.baseUrl) return fail(403, 'crossSite');
  if (!ctx.db) return fail(503, 'unavailable');
  const db = ctx.db;
  const venue = await venueBySlug(db, params.slug ?? '').catch(() => null);
  const settings = venue ? await takeawayOf(db, venue.id) : null;
  if (
    !venue ||
    !settings ||
    !venue.menuPublic ||
    !offersAny(settings) ||
    (await closedDemo(db, ctx, venue))
  )
    return fail(404, 'takeawayOff');
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || typeof raw !== 'object') return fail(400, 'takeawayKind');
  if (typeof raw.website === 'string' && raw.website !== '')
    return Response.json({ code: 'bot' }, { headers: { 'Cache-Control': 'no-store' } });
  const contact = checkContact(raw, { pickup: settings.pickupOn, delivery: settings.deliveryOn });
  if (!contact.ok) return fail(400, contact.code);
  const menu = await menuOf(db, venue.id);
  const lines = checkOrder(raw.items, menu.items);
  if (!lines) return fail(400, 'orderEmpty');
  const byId = new Map(menu.items.map((i) => [i.id, i.priceMinor]));
  const total = lines.reduce((a, l) => a + (byId.get(l.itemId) ?? 0) * l.qty, 0);
  if (!meetsMinimum(total, settings.minMinor)) return fail(400, 'takeawayMin');
  const order = await placeTakeaway(db, venue.id, contact.contact, lines, menu.items);
  if (order === 'busy') return fail(429, 'takeawayBusy');
  // The staff hear it at once (no text of ours: the sign and the amount are enough): every waiter and manager on
  // shift and the owner's browser, this venue only (never kitchen or bar).
  await pushCall(
    db,
    venue.id,
    { tableId: 0, waiterStaffId: null },
    {
      title: `${order.kind === 'delivery' ? '🛵' : '🛍️'} ${order.name}`,
      body: `${formatMinor(order.totalMinor, venue.decimals)} ${venue.currency}`,
      url: '/takeaway',
      tag: `takeaway-${order.id}`,
    },
  ).catch(() => undefined);
  // The waiters' phones too (apps that know this kind): no guest data in the message.
  await pushPhones(
    db,
    venue.id,
    { id: order.id, tableId: 0, tableName: '', waiterStaffId: null },
    'takeaway',
  ).catch(() => undefined);
  return Response.json({ code: order.code }, { headers: { 'Cache-Control': 'no-store' } });
};
