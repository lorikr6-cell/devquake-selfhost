import { waitingOrders } from '../lib/guest-orders';
import { requestCount } from '../lib/booking-data';
import { todayIn } from '../lib/dates';
import { openCalls } from '../lib/calls';
import { listTables } from '../lib/floor';
import { floorApi, mayBook } from '../lib/floor-api';
import { takeawayBadge } from '../lib/takeaway-data';
import { recentTips } from '../lib/tip-data';

// GET /api/floor/tables: the tables with their open bills and the tables calling now (the floor
// view refreshes with it and rings for new calls).
export const GET = floorApi(async ({ db, ctx, venue, actor }) => ({
  tables: (await listTables(db, venue.id)).map((t) => ({
    ...t,
    bill: t.bill ? { ...t.bill, openedAt: t.bill.openedAt.toISOString() } : null,
  })),
  calls: await openCalls(db, venue.id),
  orders: await waitingOrders(db, venue.id),
  tips: await recentTips(db, venue.id),
  // Booking requests from the public page waiting for an answer (a number, no names).
  requests: await requestCount(db, venue.id, todayIn(ctx.timeZone || 'UTC')),
  // The phones' Takeaway tab: orders waiting; null for kitchen and bar and when there is nothing to show.
  takeaway: mayBook(actor) ? await takeawayBadge(db, venue.id) : null,
}));
