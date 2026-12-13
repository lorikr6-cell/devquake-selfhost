import type { PluginContext } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import type { Venue } from './data';
import { formatMinor } from './model';
import { markPaid, type TakeawayOrder } from './takeaway-data';

type Money = Pick<Venue, 'currency' | 'decimals'>;

/**
 * For the apps, which only read the order's note: paid, cancelled and taken-off orders say so there, and so does a
 * bill that a gift card paid part of or that has a reward off, because the order's total is not what to hand back.
 */
export function forApps(orders: TakeawayOrder[], ctx: PluginContext, venue: Money) {
  const t = translator(localeOf(ctx), 'takeaway');
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  const marked = markPaid(orders, t('paidOnline'), t('takenOff'), (o) => {
    const paid = o.tenders;
    if (!paid || o.cancelReason || (!paid.gift && !o.discountBp)) return null;
    const inMoney = paid.cash + paid.card + paid.other + (o.giftGone ? paid.gift : 0);
    return paid.gift && !o.giftGone
      ? `🎁 ${t('appGift', { gift: money(paid.gift), money: money(inMoney) })}`
      : `🧾 ${t('appMoney', { money: money(inMoney) })}`;
  });
  // The number the guest shows: in the note too, the only place an app reads it from.
  return marked.map((o) => ({
    ...o,
    note: [`#${o.number}`, o.wanted ? `⏰ ${o.wanted}` : null, o.note].filter(Boolean).join(' · '),
  }));
}

/** The website shows all this itself; a waiter's phone (it sends its device token) gets it in the order's note. */
export function forDevice(
  orders: TakeawayOrder[],
  request: Request,
  ctx: PluginContext,
  venue: Money,
) {
  return request.headers.has('x-venue-device') ? forApps(orders, ctx, venue) : orders;
}
