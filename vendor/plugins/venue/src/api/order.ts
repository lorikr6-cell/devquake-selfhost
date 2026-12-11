import { jsonBody } from '../lib/api';
import { managerApi } from '../lib/manager-api';
import { HttpError } from '../lib/http';
import { orderLinesInput, receivedInput } from '../lib/purchasing';
import {
  cancelOrder,
  deleteOrder,
  ordersOf,
  receiveOrder,
  saveOrder,
  sendOrder,
  suppliersOf,
} from '../lib/purchasing-data';

const state = async (db: Parameters<typeof ordersOf>[0], venueId: number) => ({
  suppliers: await suppliersOf(db, venueId),
  orders: await ordersOf(db, venueId),
});

// PUT /api/orders/:id { action }: 'save' ({ lines, note }) changes a draft, 'send' marks it sent,
// 'receive' ({ received: [{ id, qty }] }) puts the delivery on the stock, 'cancel' cancels it.
// DELETE removes a draft or a cancelled order (owner's).
export const PUT = managerApi(async ({ request, params, db, venue, user }) => {
  const body = await jsonBody(request);
  const id = Number(params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(404, 'notFound');
  switch (body.action) {
    case 'save':
      await saveOrder(
        db,
        venue.id,
        id,
        orderLinesInput(body.lines),
        String(body.note ?? '')
          .trim()
          .slice(0, 300) || null,
      );
      break;
    case 'send':
      await sendOrder(db, venue.id, id);
      break;
    case 'receive':
      await receiveOrder(db, venue.id, id, user.displayName, receivedInput(body.received));
      break;
    case 'cancel':
      await cancelOrder(db, venue.id, id);
      break;
    default:
      throw new HttpError(400, 'generic');
  }
  return state(db, venue.id);
});

export const DELETE = managerApi(async ({ params, db, venue }) => {
  await deleteOrder(db, venue.id, Number(params.id));
  return state(db, venue.id);
});
