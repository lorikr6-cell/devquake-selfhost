import { localeOf, translator } from '../i18n';
import { ownerApi } from '../lib/api';
import { formatMinor } from '../lib/model';
import { onlinePaymentsOf } from '../lib/stripe-data';

// GET /api/app/online-payments: the venue's last 60 online card payments (whole bills, shares, items and tips),
// newest first, for the owner's Windows and Linux apps (device sign-in): to match them with Stripe's own list.
// `sessionId` is Stripe's Checkout session number (null for a whole bill). Times are UTC instants.
// A refunded payment has `refund` ('sent' or 'due'); apps that do not read it see the mark in `tableName`.
export const GET = ownerApi(async ({ db, venue, ctx }) => {
  const t = translator(localeOf(ctx), 'cardpay');
  const tk = translator(localeOf(ctx), 'takeaway');
  const payments = await onlinePaymentsOf(db, venue.id, 60);
  return {
    format: 1,
    currency: venue.currency,
    decimals: venue.decimals,
    payments: payments.map((p) => ({
      kind: p.kind,
      at: p.at.toISOString(),
      tableName: p.refund
        ? [
            `↩️ ${t(p.refund === 'due' ? 'onlineToRefund' : 'onlineRefunded')}${
              p.refundedMinor
                ? `: ${formatMinor(p.refundedMinor, venue.decimals)} ${venue.currency}`
                : ''
            }`,
            p.takeaway
              ? tk(p.takeaway === 'delivery' ? 'kindDelivery' : 'kindPickup')
              : p.tableName,
          ]
            .filter(Boolean)
            .join(' · ')
        : p.tableName,
      refund: p.refund ?? null,
      refundedMinor: p.refundedMinor ?? null,
      amountMinor: p.amountMinor,
      sessionId: p.sessionId,
    })),
  };
});
