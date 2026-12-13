// What follows a staff member's move of a takeaway order that was paid by card when ordering (0.117.0).

import { localDayOf, type PluginContext, type PluginDatabase } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { pushCall } from './calls';
import type { Venue } from './data';
import { billTakeaway } from './floor';
import { formatMinor } from './model';
import type { TakeawayOrder } from './takeaway-data';
import { isPaidOrder } from './takeaway-pay-data';

/**
 * Handed over: the paid order goes on a paid card bill. Refused: the owner and the staff on shift are reminded that
 * the money has to be given back in Stripe (the venue's key cannot do refunds).
 */
export async function afterMove(
  db: PluginDatabase,
  venue: Venue,
  order: TakeawayOrder,
  by: string,
  ctx: PluginContext,
) {
  if (order.status !== 'done' && order.status !== 'refused') return;
  if (!(await isPaidOrder(db, venue.id, order.id))) return;
  if (order.status === 'done') {
    const t = translator(localeOf(ctx), 'takeaway');
    await billTakeaway(
      db,
      venue,
      order.id,
      'card',
      by,
      localDayOf(new Date(), ctx.timeZone || 'UTC'),
      (kind) => t(kind === 'delivery' ? 'kindDelivery' : 'kindPickup'),
    ).catch((error) => console.error('venue: paid takeaway order not billed', error));
    return;
  }
  await pushCall(
    db,
    venue.id,
    { tableId: 0, waiterStaffId: null },
    {
      title: `💳 ↩️ ${order.name}`,
      body: `${formatMinor(order.totalMinor, venue.decimals)} ${venue.currency}`,
      url: '/online-payments',
      tag: `takeaway-refund-${order.id}`,
    },
  ).catch(() => undefined);
}
