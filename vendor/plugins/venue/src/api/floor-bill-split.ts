import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { PAYMENTS, type Payment } from '../lib/bill';
import { billView } from '../lib/bill-view';
import { billOfVenue, setTip, splitAndPay } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// POST /api/floor/bills/:id/split { payment or parts: { cash?, card?, other? }, lines: [{ id, qty }], tipPercent?, loyaltyCode?, giftCode?, reward? }: some guests pay
// their part (whole lines or part of a line's quantity); the rest stays open on the table. The
// answer says which bill was paid and gives the open bill that is left (null when all was paid).
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  const body = await jsonBody(request);
  // `parts` pays the part with more than one method (amounts adding up to its total); else one `payment`.
  const parts = body.parts === undefined ? undefined : body.parts;
  const payment = PAYMENTS.includes(body.payment as Payment)
    ? (body.payment as Payment)
    : parts !== undefined
      ? 'cash'
      : null;
  if (!payment) throw new HttpError(400, 'payment');
  const choices = Array.isArray(body.lines)
    ? body.lines.map((l: { id?: unknown; qty?: unknown }) => ({
        id: Number(l?.id),
        qty: Number(l?.qty),
      }))
    : [];
  const id = Number(params.id);
  if (body.tipPercent !== undefined) {
    const percent = body.tipPercent === null ? null : Number(body.tipPercent);
    await setTip(db, id, {
      percent: percent !== null && venue.tips.tipPercents.includes(percent) ? percent : null,
      fixed: body.tipFixed === true,
    });
  }
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const result = await splitAndPay(
    db,
    venue,
    id,
    choices,
    payment,
    actor.name,
    day,
    typeof body.loyaltyCode === 'string' && body.loyaltyCode.trim() ? body.loyaltyCode : undefined,
    parts,
    typeof body.giftCode === 'string' && body.giftCode.trim() ? body.giftCode : undefined,
    body.reward === true,
  );
  if (!result.ok) {
    const status =
      result.error === 'billClosed' ||
      result.error === 'prepaid' ||
      result.error === 'loyaltyNotReady' ||
      result.error === 'rewardHasDiscount'
        ? 409
        : 400;
    throw new HttpError(status, result.error);
  }
  const [paid, rest] = await Promise.all([
    billOfVenue(db, venue.id, result.paidBillId),
    result.billOpen ? billOfVenue(db, venue.id, id) : Promise.resolve(null),
  ]);
  return { paid: billView(paid!, venue), bill: rest ? billView(rest, venue) : null };
});
