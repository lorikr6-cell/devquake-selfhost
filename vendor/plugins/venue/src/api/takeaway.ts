import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { keysOf } from '../lib/card-payments-data';
import { menuOf, venueBySlug } from '../lib/data';
import { closedDemo } from '../lib/demo-access';
import { checkOrder } from '../lib/guest-orders';
import { guestEmail } from '../lib/takeaway-mail';
import { sendOrderEmail } from '../lib/takeaway-mail-send';
import { secretKeyFrom } from '../lib/secret-box';
import { checkContact, meetsMinimum, minimumOrder, offersAny } from '../lib/takeaway';
import { cardMinimum } from '../lib/stripe';
import { placeTakeaway, takeawayOf } from '../lib/takeaway-data';
import { pausedUntil } from '../lib/takeaway-pause';
import { keepWanted, laterTimes } from '../lib/takeaway-later';
import { startTakeawayPay, takeawayPayOffer, tellStaffOfOrder } from '../lib/takeaway-pay-data';

// POST /api/takeaway/:slug { kind, name, phone, address?, note?, email?, at?, items: [{ itemId, qty, note }], website? }: a guest's
// takeaway or delivery order from the venue page (an open route: no account; the Origin must be this site). It waits
// as `waiting` until the staff accept it; the guest pays when it is handed over, or by card (0.117.0): when the venue
// requires that, the order is `unpaid` until Stripe confirms, and the answer holds `payUrl`. A filled hidden `website` field is a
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
  if (await pausedUntil(db, venue.id)) return fail(409, 'takeawayPaused');
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || typeof raw !== 'object') return fail(400, 'takeawayKind');
  if (typeof raw.website === 'string' && raw.website !== '')
    return Response.json({ code: 'bot' }, { headers: { 'Cache-Control': 'no-store' } });
  const contact = checkContact(raw, { pickup: settings.pickupOn, delivery: settings.deliveryOn });
  if (!contact.ok) return fail(400, contact.code);
  // Optional: where to send the order number and link, and later the venue's answer.
  const email = ctx.guestMail ? guestEmail(raw.email) : null;
  if (email === undefined) return fail(400, 'takeawayEmail');
  // As soon as possible, or a time later today that the venue offers.
  let wanted: { time: string; zone: string } | null = null;
  if (typeof raw.at === 'string' && raw.at !== '') {
    const { times, zone } = await laterTimes(db, venue.id, ctx.timeZone, settings.prepMinutes, 15);
    if (!times.includes(raw.at)) return fail(409, 'takeawayTime');
    wanted = { time: raw.at, zone };
  }
  const menu = await menuOf(db, venue.id);
  const lines = checkOrder(raw.items, menu.items);
  if (!lines) return fail(400, 'orderEmpty');
  const byId = new Map(menu.items.map((i) => [i.id, i.priceMinor]));
  const total = lines.reduce((a, l) => a + (byId.get(l.itemId) ?? 0) * l.qty, 0);
  // Paying by card when ordering, as far as it works at this venue now.
  const secret = secretKeyFrom();
  const offer = await takeawayPayOffer(db, venue, !!secret);
  const minimum = minimumOrder(
    settings.minMinor,
    offer,
    cardMinimum(venue.currency, venue.decimals),
  );
  if (!meetsMinimum(total, minimum)) return fail(400, 'takeawayMin');
  const payFirst = offer === 'required';
  const order = await placeTakeaway(db, venue.id, contact.contact, lines, menu.items, payFirst);
  if (order === 'busy') return fail(429, 'takeawayBusy');
  if (wanted && (await keepWanted(db, venue.id, order.id, wanted.time, wanted.zone)))
    order.wanted = wanted.time;
  const mail = email ? await sendOrderEmail(db, ctx, venue, order, email, payFirst) : undefined;
  if (payFirst) {
    // Straight to Stripe's page; if that fails, the guest's own page has the button to try again.
    const keys = await keysOf(db, venue.id, secret!);
    const started = keys
      ? await startTakeawayPay(db, venue, order.code, keys.apiKey, ctx.baseUrl)
      : null;
    return Response.json(
      { code: order.code, payUrl: started?.ok ? started.url : undefined, mail },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
  // The staff hear it at once: every waiter and manager on shift and the owner, this venue only.
  await tellStaffOfOrder(db, venue, order, false);
  return Response.json({ code: order.code, mail }, { headers: { 'Cache-Control': 'no-store' } });
};
