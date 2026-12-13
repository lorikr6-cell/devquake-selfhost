import { localDayOf } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { jsonBody } from '../lib/api';
import { PAYMENTS, type Payment } from '../lib/bill';
import { billTakeaway } from '../lib/floor';
import { cleanPayNote } from '../lib/takeaway';
import { forDevice } from '../lib/takeaway-device';
import { floorApi, mayBook } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { takeawayList } from '../lib/takeaway-data';

// POST /api/floor/takeaway/:id/bill { payment | parts, note?, giftCode?, loyaltyCode?, reward? }: the guest paid at the handover. The order goes on a paid bill of its
// own (sales, closing, reports, payment note) and is handed over. Owner, managers and waiters.
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  const body = await jsonBody(request);
  // With several methods the amounts say how it was paid.
  const payment = body.parts === undefined ? body.payment : 'cash';
  if (!PAYMENTS.includes(payment as Payment)) throw new HttpError(400, 'payment');
  const note = cleanPayNote(body.note);
  // "Another way" says how. The waiters' phones cannot ask yet, so theirs is taken without.
  if (payment === 'other' && !note && !request.headers.has('x-venue-device'))
    throw new HttpError(400, 'takeawayPayNote');
  const t = translator(localeOf(ctx), 'takeaway');
  const billId = await billTakeaway(
    db,
    venue,
    Number(params.id),
    payment as Payment,
    actor.name,
    localDayOf(new Date(), ctx.timeZone || 'UTC'),
    (kind) => t(kind === 'delivery' ? 'kindDelivery' : 'kindPickup'),
    note,
    {
      giftCode: text(body.giftCode),
      parts: body.parts,
      loyaltyCode: text(body.loyaltyCode),
      reward: body.reward === true,
    },
  );
  if (billId === null) throw new HttpError(409, 'takeawayAnswered');
  return { orders: forDevice(await takeawayList(db, venue.id), request, ctx, venue) };
});
