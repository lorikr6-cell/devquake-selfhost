import { ownerApi } from '../lib/api';
import { onlinePaymentsOf } from '../lib/stripe-data';

// GET /api/app/online-payments: the venue's last 60 online card payments (whole bills, shares, items and tips),
// newest first, for the owner's Windows and Linux apps (device sign-in): to match them with Stripe's own list.
// `sessionId` is Stripe's Checkout session number (null for a whole bill). Times are UTC instants.
export const GET = ownerApi(async ({ db, venue }) => {
  const payments = await onlinePaymentsOf(db, venue.id, 60);
  return {
    format: 1,
    currency: venue.currency,
    decimals: venue.decimals,
    payments: payments.map((p) => ({
      kind: p.kind,
      at: p.at.toISOString(),
      tableName: p.tableName,
      amountMinor: p.amountMinor,
      sessionId: p.sessionId,
    })),
  };
});
