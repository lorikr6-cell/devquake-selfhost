import { randomBytes } from 'node:crypto';
import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { checkOnline, codeFromBytes } from '../lib/booking';
import { availabilityInput } from '../lib/hours-data';
import { availableTimes, freeTables } from '../lib/availability';
import { createOnlineRequest } from '../lib/booking-data';
import { pushCall } from '../lib/calls';
import { pushPhones } from '../lib/phones';
import { venueBySlug } from '../lib/data';
import { closedDemo } from '../lib/demo-access';
import { daysBetween, isIsoDate, minutesNowIn, todayIn } from '../lib/dates';
import { venueZone } from '../lib/venue-zone';

// POST /api/book/:slug { day, time, partySize, guestName, phone, note?, website? }: a guest's booking
// request from the public page (an open route: no account; the venue must have switched online booking
// on). The request waits as `requested` until the venue accepts it; the answer holds the guest's code.
// A filled `website` field (hidden from people) is a bot; limits on open requests, per hour and per
// phone number keep one venue from being flooded. No address of the guest is kept.
export const POST: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (status: number, key: string) =>
    Response.json({ error: t(`errors.${key}`), code: key }, { status });
  if (request.headers.get('origin') !== ctx.baseUrl) return fail(403, 'crossSite');
  if (!ctx.db) return fail(503, 'unavailable');
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue || !venue.booking.online || (await closedDemo(ctx.db, ctx, venue)))
    return fail(404, 'bookingClosed');
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || typeof raw !== 'object') return fail(400, 'bookingBad');
  const timeZone = venueZone(venue, ctx.timeZone);
  const today = todayIn(timeZone);
  const check = checkOnline(
    raw,
    venue.booking,
    today,
    minutesNowIn(timeZone),
    daysBetween,
    // With the host's guest mail the guest gives an address for the venue's answer.
    Boolean(ctx.guestMail),
  );
  if (!check.ok) return fail(400, check.error);
  // Only a time the venue is open and has a free table for: checked again here, not just on the form.
  const input = await availabilityInput(
    ctx.db,
    venue.id,
    check.value.day,
    check.value.partySize,
    today,
    minutesNowIn(timeZone),
    daysBetween(today, check.value.day) * 24 * 60,
    venue.booking.noticeHours,
  );
  if (!availableTimes(input).includes(check.value.time)) return fail(409, 'bookingTaken');
  const candidates = freeTables(input, check.value.time).map((x) => ({ id: x.id, name: x.name }));
  const code = codeFromBytes(randomBytes(16));
  const result = await createOnlineRequest(
    ctx.db,
    venue.id,
    check.value,
    code,
    today,
    candidates,
    localeOf(ctx),
  );
  if (result === 'taken') return fail(409, 'bookingTaken');
  if (result === 'busy') return fail(429, 'bookingBusy');
  if (result === 'tooMany') return fail(429, 'bookingTooMany');
  // The venue hears it: browser notifications to the waiters and managers (or the owner's browser), this
  // venue only (the owner's rule for every notification); never the kitchen or bar.
  await pushCall(
    ctx.db,
    venue.id,
    { tableId: 0, waiterStaffId: null },
    {
      title: t('booking.pushTitle'),
      body: t('booking.pushBody', {
        count: check.value.partySize,
        day: check.value.day,
        time: check.value.time,
      }),
      url: '/reservations',
      tag: 'booking-request',
    },
  ).catch(() => undefined);
  // The waiters' phones too (Android and iPhone apps): no table, no guest data, just "a new request".
  await pushPhones(
    ctx.db,
    venue.id,
    { id: 0, tableId: 0, tableName: '', waiterStaffId: null },
    'booking',
  ).catch(() => undefined);
  return Response.json({ code }, { headers: { 'Cache-Control': 'no-store' } });
};

// GET /api/book/:slug?day=YYYY-MM-DD&party=N: the times a guest can pick that day (open hours, notice, a
// free table with enough seats). No personal data; never cached.
export const GET: PluginApiHandler = async (request, { params, ctx }) => {
  const t = translator(localeOf(ctx));
  const fail = (status: number, key: string) =>
    Response.json({ error: t(`errors.${key}`), code: key }, { status });
  if (!ctx.db) return fail(503, 'unavailable');
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue || !venue.booking.online || (await closedDemo(ctx.db, ctx, venue)))
    return fail(404, 'bookingClosed');
  const url = new URL(request.url);
  const day = url.searchParams.get('day') ?? '';
  const party = Number(url.searchParams.get('party'));
  const timeZone = venueZone(venue, ctx.timeZone);
  const today = todayIn(timeZone);
  const ahead = isIsoDate(day) ? daysBetween(today, day) : -1;
  if (ahead < 0 || ahead > venue.booking.daysAhead) return fail(400, 'bookingBad');
  if (!Number.isInteger(party) || party < 1 || party > venue.booking.maxParty)
    return fail(400, 'bookingParty');
  const input = await availabilityInput(
    ctx.db,
    venue.id,
    day,
    party,
    today,
    minutesNowIn(timeZone),
    ahead * 24 * 60,
    venue.booking.noticeHours,
  );
  return Response.json(
    { times: availableTimes(input), closed: input.hours === null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};
