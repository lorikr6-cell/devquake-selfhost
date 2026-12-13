import type { PluginContext } from '@devquake/plugin-sdk';
import { localizePath } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import type { Venue } from './data';
import { formatMinor } from './model';
import type { TakeawayOrder } from './takeaway-data';
import { orderEmail } from './takeaway-mail';

/** Sends the order email. A failed send never undoes the order: the guest is told to keep the page. */
export async function sendOrderEmail(
  ctx: PluginContext,
  venue: Venue,
  order: TakeawayOrder,
  to: string,
  payFirst: boolean,
): Promise<'sent' | 'failed'> {
  if (!ctx.guestMail) return 'failed';
  const locale = localeOf(ctx);
  const t = translator(locale, 'takeaway');
  const result = await ctx.guestMail
    .send({
      to,
      locale,
      content: orderEmail(t, {
        venue: venue.name,
        number: order.number,
        lines: order.lines,
        total: `${formatMinor(order.totalMinor, venue.decimals)} ${venue.currency}`,
        payFirst,
      }),
      link: {
        label: t('mailButton'),
        url: `${ctx.baseUrl}${localizePath(`/o/${order.code}`, locale)}`,
      },
      key: `takeaway:${order.id}:order`,
    })
    .catch(() => null);
  if (result?.ok) return 'sent';
  console.error('[venue] the order email was not sent:', result?.error ?? 'error');
  return 'failed';
}
