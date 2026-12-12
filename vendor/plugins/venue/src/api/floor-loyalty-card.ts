import { localDayOf } from '@devquake/plugin-sdk';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { cleanCardCode } from '../lib/loyalty';
import { cardByCode, cardStatus, loyaltyOf, redeemCard } from '../lib/loyalty-data';

const notStaff = (role: string) => role === 'kitchen' || role === 'bar';

// GET /api/floor/loyalty/:code: a card's stamps, for the waiter at the till (owner, manager, waiter).
export const GET = floorApi(async ({ params, db, venue, actor }) => {
  if (notStaff(actor.role)) throw new HttpError(403, 'notWaiter');
  const settings = await loyaltyOf(db, venue.id);
  // The phones tell "switched off" from "no such card".
  if (!settings.on) throw new HttpError(409, 'loyaltyOff');
  const code = cleanCardCode(params.code);
  const card = code ? await cardByCode(db, venue.id, code) : null;
  if (!card) throw new HttpError(404, 'loyaltyBad');
  return {
    card,
    status: cardStatus(card, settings),
    reward: settings.reward,
    guestPath: `/l/${venue.slug}/${card.code}`,
  };
});

// POST /api/floor/loyalty/:code: the reward is given; the stamps for it come off (once, even if two tablets press it).
export const POST = floorApi(async ({ params, db, ctx, venue, actor }) => {
  if (notStaff(actor.role)) throw new HttpError(403, 'notWaiter');
  const settings = await loyaltyOf(db, venue.id);
  const code = cleanCardCode(params.code);
  if (!settings.on || !code) throw new HttpError(404, 'loyaltyBad');
  if (
    !(await redeemCard(
      db,
      venue.id,
      code,
      settings.stamps,
      localDayOf(new Date(), ctx.timeZone || 'UTC'),
    ))
  )
    throw new HttpError(409, 'loyaltyNotReady');
  const card = await cardByCode(db, venue.id, code);
  return { card, status: card ? cardStatus(card, settings) : null, reward: settings.reward };
});
