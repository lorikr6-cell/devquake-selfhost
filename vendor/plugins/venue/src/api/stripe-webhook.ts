import { localDayOf, type PluginApiHandler } from '@devquake/plugin-sdk';
import { keysOf } from '../lib/card-payments-data';
import { venueBySlug } from '../lib/data';
import { zoneOf } from '../lib/happy-data';
import { secretKeyFrom } from '../lib/secret-box';
import { readEvent } from '../lib/stripe';
import { verifyStripeSignature } from '../lib/stripe-sign';
import { applyPaidEvent, recordDecline } from '../lib/stripe-data';
import { billOfVenue } from '../lib/floor';
import { pushCall } from '../lib/calls';
import { tellDeclined, tellPaid } from '../lib/pay-alerts';
import { pushPhones } from '../lib/phones';
import { fromStripeAmount } from '../lib/stripe';
import { formatMinor } from '../lib/model';

// POST /api/stripe-webhook/:slug: Stripe tells the venue's endpoint that a Checkout Session was paid, or that a card was
// declined (ADR 0119).
// There is no Origin and no cookie here: the ONLY proof is Stripe's signature over the raw body under the venue's
// own signing secret (HMAC-SHA256, five minutes of tolerance). Anything unsigned, old or malformed is refused
// before the body is read as data. The bill is closed as paid by card only by this route.
const MAX_BODY = 100_000;

export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const refuse = (status: number) => new Response(null, { status });
  if (!ctx.db) return refuse(503);
  const key = secretKeyFrom();
  if (!key) return refuse(503);
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY) return refuse(413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return refuse(413);
  const venue = await venueBySlug(ctx.db, params.slug ?? '');
  if (!venue) return refuse(404);
  const keys = await keysOf(ctx.db, venue.id, key);
  if (!keys) return refuse(404);
  if (!verifyStripeSignature(raw, request.headers.get('stripe-signature'), keys.webhookSecret))
    return refuse(400);
  const read = readEvent(raw);
  if (read.kind === 'bad') return refuse(400);
  if (read.kind === 'ignored') return Response.json({ received: true });
  if (read.kind === 'declined') {
    // Only what the table's screen shows; the bill stays open whatever Stripe says here.
    if (read.event.venueId === venue.id && (await recordDecline(ctx.db, venue.id, read.event)))
      await tellDeclined(ctx.db, venue, read.event.billId);
    return Response.json({ received: true });
  }
  const zone = (await zoneOf(ctx.db, venue.id).catch(() => null)) || ctx.timeZone || 'UTC';
  try {
    const outcome = await applyPaidEvent(ctx.db, venue, read.event, localDayOf(new Date(), zone));
    if (outcome === 'paid') await tellPaid(ctx.db, venue, read.event.billId);
    if (outcome === 'flagged') {
      // The staff hear about money the bill could not take, so a refund is not forgotten: browser notifications to
      // the table's waiter (else every waiter and manager on shift and the owner), this venue only. No words,
      // because nobody here has a language: a warning sign, the table and the amount.
      const bill = await billOfVenue(ctx.db, venue.id, read.event.billId).catch(() => null);
      const paid = fromStripeAmount(read.event.amountTotal, venue.currency, venue.decimals);
      await pushCall(
        ctx.db,
        venue.id,
        { tableId: bill?.tableId ?? 0, waiterStaffId: bill?.waiterStaffId ?? null },
        {
          title: `💳 ⚠️ ${bill?.tableName ?? venue.name}`,
          body: `${formatMinor(paid, venue.decimals)} ${venue.currency}`,
          url: '/floor',
          tag: `card-flag-${read.event.billId}`,
        },
      ).catch(() => undefined);
      // The waiters' phones too (apps that know the kind): the table's name, no amount, the app writes the text.
      await pushPhones(
        ctx.db,
        venue.id,
        {
          id: read.event.billId,
          tableId: bill?.tableId ?? 0,
          tableName: bill?.tableName ?? '',
          waiterStaffId: bill?.waiterStaffId ?? null,
        },
        'cardflag',
      ).catch(() => undefined);
    }
    if (outcome === 'tip') {
      // A guest left a tip after paying: tell the table's waiter (else the waiters and managers on shift and the
      // owner), this venue only, without words: a coin, the table and the amount. The floor also lists it.
      const bill = await billOfVenue(ctx.db, venue.id, read.event.billId).catch(() => null);
      const tip = fromStripeAmount(read.event.amountTotal, venue.currency, venue.decimals);
      await pushCall(
        ctx.db,
        venue.id,
        { tableId: bill?.tableId ?? 0, waiterStaffId: bill?.waiterStaffId ?? null },
        {
          title: `💶 ${bill?.tableName ?? venue.name}`,
          body: `+${formatMinor(tip, venue.decimals)} ${venue.currency}`,
          url: '/floor',
          tag: `tip-${read.event.billId}`,
        },
      ).catch(() => undefined);
      // And the waiters' phones whose app knows the kind (no amount: the app writes "tip at <table>").
      await pushPhones(
        ctx.db,
        venue.id,
        {
          id: read.event.billId,
          tableId: bill?.tableId ?? 0,
          tableName: bill?.tableName ?? '',
          waiterStaffId: bill?.waiterStaffId ?? null,
        },
        'tip',
      ).catch(() => undefined);
    }
    return Response.json({ received: true, outcome });
  } catch (error) {
    // Stripe will retry later; the bill stays open meanwhile.
    console.error('venue stripe webhook failed', error);
    return refuse(500);
  }
};
