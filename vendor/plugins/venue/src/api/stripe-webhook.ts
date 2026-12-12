import { localDayOf, type PluginApiHandler } from '@devquake/plugin-sdk';
import { keysOf } from '../lib/card-payments-data';
import { venueBySlug } from '../lib/data';
import { zoneOf } from '../lib/happy-data';
import { secretKeyFrom } from '../lib/secret-box';
import { readEvent } from '../lib/stripe';
import { verifyStripeSignature } from '../lib/stripe-sign';
import { applyPaidEvent } from '../lib/stripe-data';

// POST /api/stripe-webhook/:slug: Stripe tells the venue's endpoint that a Checkout Session was paid (ADR 0119).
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
  const zone = (await zoneOf(ctx.db, venue.id).catch(() => null)) || ctx.timeZone || 'UTC';
  try {
    const outcome = await applyPaidEvent(ctx.db, venue, read.event, localDayOf(new Date(), zone));
    return Response.json({ received: true, outcome });
  } catch (error) {
    // Stripe will retry later; the bill stays open meanwhile.
    console.error('venue stripe webhook failed', error);
    return refuse(500);
  }
};
