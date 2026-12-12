import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { PAYMENTS, type Payment } from '../lib/bill';
import { billView } from '../lib/bill-view';
import { billOfVenue, finalizeBill, setTip } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { cleanCardCode } from '../lib/loyalty';
import { cardByCode, cardStatus, loyaltyOf } from '../lib/loyalty-data';
import { HttpError } from '../lib/http';

// POST /api/floor/bills/:id/finalize { payment | parts: { cash?, card?, other? }, tipPercent?, tipFixed?, giftCode?, loyaltyCode? }: the guests paid (a gift card
// code pays up to its balance first; `payment` covers the rest). The
// bill's numbers go into the day's sales, the table is free, and the bill's code is retired.
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  const body = await jsonBody(request);
  // `parts` pays with more than one method (amounts in minor units adding up to what is due); else one `payment`.
  const parts = body.parts === undefined ? undefined : body.parts;
  const payment = PAYMENTS.includes(body.payment as Payment)
    ? (body.payment as Payment)
    : parts !== undefined
      ? 'cash'
      : null;
  if (!payment) throw new HttpError(400, 'payment');
  const id = Number(params.id);
  if (body.tipPercent !== undefined || body.tipFixed !== undefined) {
    const percent = body.tipPercent === null ? null : Number(body.tipPercent);
    await setTip(db, id, {
      percent: percent !== null && venue.tips.tipPercents.includes(percent) ? percent : null,
      fixed: body.tipFixed === true,
    });
  }
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  const gift =
    typeof body.giftCode === 'string' && body.giftCode.trim() ? body.giftCode : undefined;
  // The card's stamps before, to tell whether this bill added one (it does not below the owner's minimum).
  const cardCode = cleanCardCode(body.loyaltyCode);
  const before = cardCode ? await cardByCode(db, venue.id, cardCode).catch(() => null) : null;
  const done = await finalizeBill(
    db,
    venue,
    id,
    payment,
    actor.name,
    day,
    gift,
    parts,
    typeof body.loyaltyCode === 'string' && body.loyaltyCode.trim() ? body.loyaltyCode : undefined,
  );
  if (done === 'giftBad') throw new HttpError(400, 'giftBad');
  if (done === 'partsBad') throw new HttpError(400, 'partsBad');
  if (done === 'loyaltyBad') throw new HttpError(400, 'loyaltyBad');
  if (done === 'prepaidOver') throw new HttpError(409, 'prepaidOver');
  if (!done) throw new HttpError(409, 'billClosed');
  // The card's stamps after this bill, for the till to show ("Stamp added: 7 of 10", or a reward is ready).
  const settings = await loyaltyOf(db, venue.id).catch(() => null);
  const card = settings?.on && cardCode ? await cardByCode(db, venue.id, cardCode) : null;
  const loyalty =
    settings && card
      ? {
          ...cardStatus(card, settings),
          reward: settings.reward,
          code: card.code,
          stamped: card.stamps > (before?.stamps ?? card.stamps),
        }
      : null;
  return { bill: { ...billView((await billOfVenue(db, venue.id, id))!, venue), loyalty } };
});
