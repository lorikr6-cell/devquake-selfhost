import type { PluginContext } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { markPaid, type TakeawayOrder } from './takeaway-data';

/** The website shows "paid" itself; a waiter's phone (it sends its device token) gets it in the order's note. */
export function forDevice(orders: TakeawayOrder[], request: Request, ctx: PluginContext) {
  const t = translator(localeOf(ctx), 'takeaway');
  return request.headers.has('x-venue-device')
    ? markPaid(orders, t('paidOnline'), t('takenOff'))
    : orders;
}
