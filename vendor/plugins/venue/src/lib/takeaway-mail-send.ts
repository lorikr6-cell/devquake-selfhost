import type { PluginContext, PluginDatabase } from '@devquake/plugin-sdk';
import { formatDateTime, localizePath } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import type { Venue } from './data';
import { formatMinor } from './model';
import { orderNumber } from './order-number';
import type { TakeawayOrder } from './takeaway-data';
import { forgetGuestContact, keepGuestContact } from './takeaway-guest-contact';
import { answerEmail, orderEmail, type Answer } from './takeaway-mail';

/** One email through the host, with the button to the guest's order page. Never throws. */
async function send(
  ctx: PluginContext,
  to: string,
  locale: ReturnType<typeof localeOf>,
  content: ReturnType<typeof orderEmail>,
  code: string,
  key: string,
): Promise<boolean> {
  if (!ctx.guestMail) return false;
  const t = translator(locale, 'takeaway');
  const result = await ctx.guestMail
    .send({
      to,
      locale,
      content,
      link: { label: t('mailButton'), url: `${ctx.baseUrl}${localizePath(`/o/${code}`, locale)}` },
      key,
    })
    .catch(() => null);
  if (result?.ok) return true;
  console.error('[venue] an order email was not sent:', result?.error ?? 'error');
  return false;
}

/**
 * Sends the first email, with the order number and link, and keeps the address for the venue's answer. A failed send
 * never undoes the order: the guest is told to keep the page.
 */
export async function sendOrderEmail(
  db: PluginDatabase,
  ctx: PluginContext,
  venue: Venue,
  order: TakeawayOrder,
  to: string,
  payFirst: boolean,
): Promise<'sent' | 'failed'> {
  const locale = localeOf(ctx);
  const willAnswer = await keepGuestContact(db, venue.id, order.id, {
    email: to,
    locale,
    timeZone: ctx.timeZone || 'UTC',
  });
  const content = orderEmail(translator(locale, 'takeaway'), {
    venue: venue.name,
    number: order.number,
    lines: order.lines,
    total: `${formatMinor(order.totalMinor, venue.decimals)} ${venue.currency}`,
    payFirst,
    wanted: order.wanted,
    willAnswer,
  });
  const ok = await send(ctx, to, locale, content, order.code, `takeaway:${order.id}:order`);
  return ok ? 'sent' : 'failed';
}

interface AnswerRow {
  code: string;
  status: string;
  guest_email: string | null;
  guest_locale: string | null;
  guest_tz: string | null;
  eta_at: Date | string | null;
  cancelled_at: Date | string | null;
  cancel_reason: string | null;
}

/**
 * After the staff moved or cancelled an order: tells a guest who left an address that it was accepted (with the time
 * it should be ready), refused or cancelled, and forgets the address once nothing more will be sent.
 */
export async function tellGuestOfOrder(
  db: PluginDatabase,
  venue: Venue,
  orderId: number,
  ctx: PluginContext,
) {
  try {
    // Without the columns of migration 0061 (or 0057) this fails, and there is nobody to tell.
    const [row] = await db.query<AnswerRow>(
      `SELECT code, status, guest_email, guest_locale, guest_tz, eta_at, cancelled_at, cancel_reason
         FROM takeaway_orders WHERE id = ? AND venue_id = ?`,
      [orderId, venue.id],
    );
    if (!row?.guest_email) return;
    const answer: Answer | null = row.cancelled_at
      ? 'cancelled'
      : row.status === 'accepted' || row.status === 'refused'
        ? row.status
        : null;
    if (answer) {
      const locale = localeOf({ locale: row.guest_locale ?? undefined });
      const paid = await db
        .query(
          `SELECT 1 AS x FROM takeaway_pays
            WHERE venue_id = ? AND order_id = ? AND status IN ('paid', 'refunded') LIMIT 1`,
          [venue.id, orderId],
        )
        .catch(() => []);
      const content = answerEmail(translator(locale, 'takeaway'), {
        venue: venue.name,
        number: orderNumber(row.code),
        answer,
        readyAt:
          answer === 'accepted' && row.eta_at
            ? formatDateTime(new Date(row.eta_at), row.guest_tz || 'UTC', 'time', locale)
            : null,
        reason: answer === 'cancelled' ? row.cancel_reason : null,
        moneyBack: answer !== 'accepted' && paid.length > 0,
      });
      await send(ctx, row.guest_email, locale, content, row.code, `takeaway:${orderId}:${answer}`);
    }
    if (answer === 'refused' || answer === 'cancelled' || row.status === 'done')
      await forgetGuestContact(db, venue.id, orderId);
  } catch (error) {
    console.error('[venue] the guest was not told about an order:', error);
  }
}
