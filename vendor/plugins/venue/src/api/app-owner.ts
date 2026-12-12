import { listStaff, listTablets, menuOf } from '../lib/data';
import { addDays, todayIn } from '../lib/dates';
import { listTables, salesDays, topItems } from '../lib/floor';
import { openCalls } from '../lib/calls';
import { ownerApi } from '../lib/api';
import { allergensOf, formatMinor } from '../lib/model';
import { ingredientsOf } from '../lib/stock';
import { todayStatus } from '../lib/haccp';
import { checksOfDay, listPoints } from '../lib/haccp-data';
import { requestCount } from '../lib/booking-data';
import { onShiftNow } from '../lib/clock-data';
import { waitingOrders } from '../lib/guest-orders';
import { takeawayWaiting } from '../lib/takeaway-data';
import { reservationsOfDay } from '../lib/reservations-data';
import { secretKeyFrom } from '../lib/secret-box';
import { cardPayStateOf } from '../lib/stripe-data';
import { landingOf } from '../lib/landing-data';

// GET /api/app/owner: everything the owner's Windows app shows in one answer (the venue, the
// menu with every field to edit, tables, staff, devices, stock and today's takings). The owner
// only (device sign-in on venue.devquake.com, ADR 0067); format 1.
export const GET = ownerApi(async ({ db, venue, ctx }) => {
  const today = todayIn(ctx.timeZone || 'UTC');
  const [
    menu,
    tables,
    staff,
    tablets,
    calls,
    days,
    ingredients,
    reservations,
    points,
    checks,
    requests,
    orders,
    takeawayCount,
    onShift,
    best,
  ] = await Promise.all([
    menuOf(db, venue.id),
    listTables(db, venue.id),
    listStaff(db, venue.id),
    listTablets(db, venue.id),
    openCalls(db, venue.id),
    salesDays(db, venue.id, addDays(today, -6), today),
    ingredientsOf(db, venue.id),
    reservationsOfDay(db, venue.id, today),
    listPoints(db, venue.id),
    checksOfDay(db, venue.id, today),
    requestCount(db, venue.id, today),
    waitingOrders(db, venue.id),
    takeawayWaiting(db, venue.id),
    onShiftNow(db, venue.id),
    topItems(db, venue.id, today.slice(0, 7), today.slice(0, 7)),
  ]);
  // For the overview: today's bookings and what the hygiene logs still need (additive fields).
  const active = reservations.filter((r) => r.status === 'booked' || r.status === 'seated');
  const hygiene = todayStatus(points, checks);
  // Card payments (0.70.0): state only, the keys are set up on the website.
  const cardPay = await cardPayStateOf(db, venue.id, secretKeyFrom() !== null);
  const landing = await landingOf(db, venue.id);
  return {
    format: 1,
    venue: {
      name: venue.name,
      slug: venue.slug,
      country: venue.country,
      currency: venue.currency,
      decimals: venue.decimals,
      vatRates: venue.vatRates,
      menuPublic: venue.menuPublic,
      menuUrl: `${ctx.baseUrl}/m/${venue.slug}`,
      coursesOn: venue.coursesOn,
      tips: {
        mode: venue.tips.tipMode,
        percents: venue.tips.tipPercents,
        fixedMinor: venue.tips.tipFixedMinor,
      },
      guestOrders: venue.guestOrders,
      booking: venue.booking,
      bookUrl: `${ctx.baseUrl}/book/${venue.slug}`,
      // The venue page for guests (0.91.0): switched on and off with PUT /api/venue/landing-on.
      landing: { on: landing.enabled, url: `${ctx.baseUrl}/v/${venue.slug}` },
    },
    today: {
      day: today,
      bills: days.find((d) => d.day === today)?.bills ?? 0,
      gross: days.find((d) => d.day === today)?.gross ?? 0,
      // The last seven days' takings, oldest first, a day with no sales as 0 (0.62.0).
      last7: Array.from({ length: 7 }, (_, i) => {
        const day = addDays(today, i - 6);
        const d = days.find((x) => x.day === day);
        return { day, gross: d?.gross ?? 0, bills: d?.bills ?? 0 };
      }),
      reservations: active.length,
      guests: active.reduce((a, r) => a + r.partySize, 0),
      hygieneDue: hygiene.reduce((a, s) => a + Math.max(0, s.due - s.done), 0),
      hygieneAlerts: hygiene.filter((s) => s.alert).length,
      // Online booking requests waiting for an answer (0.58.0).
      bookingRequests: requests,
      // Guests' orders waiting for an answer (0.59.0).
      guestOrdersWaiting: orders.length,
      // Takeaway and delivery orders waiting for an answer (0.101.0).
      takeawayWaiting: takeawayCount,
      // Who is clocked in now (0.61.0), earliest first.
      // This month's five best-selling items by takings (0.63.0; the sales are kept per month).
      topItems: best.slice(0, 5),
      onShift: onShift.map((e) => ({ name: e.name, since: e.clockIn })),
      // The next bookings of the day for the overview (0.60.0): booked or seated, at most 8.
      bookings: active.slice(0, 8).map((r) => ({
        time: r.time,
        guestName: r.guestName,
        partySize: r.partySize,
        tableName: r.tableName,
      })),
    },
    // Card payments at the table (0.70.0, additive): `available` false means this server does not offer them.
    cardPay,
    categories: menu.categories,
    items: menu.items.map((i) => ({
      id: i.id,
      categoryId: i.categoryId,
      name: i.name,
      description: i.description,
      priceMinor: i.priceMinor,
      price: formatMinor(i.priceMinor, venue.decimals),
      vatRate: i.vatRate,
      station: i.station,
      course: i.course,
      allergens: allergensOf(i.allergens),
      available: i.available,
      short: i.short,
    })),
    tables: tables.map((t) => ({
      id: t.id,
      name: t.name,
      seats: t.seats,
      waiterId: t.waiterId,
      open: t.bill ? { gross: t.bill.gross, waiterName: t.bill.waiterName } : null,
    })),
    staff,
    devices: tablets.map((d) => ({
      id: d.id,
      name: d.name,
      kind: d.kind,
      createdAt: new Date(d.createdAt).toISOString(),
      lastUsedAt: d.lastUsedAt ? new Date(d.lastUsedAt).toISOString() : null,
    })),
    stock: ingredients,
    openCalls: calls.length,
  };
});
