import type { PluginPageProps } from '@devquake/plugin-sdk';
import { formatDateTime } from '@devquake/ui';
import { GuestBill } from '../components/guest-bill';
import { localeOf, translator } from '../i18n';
import { BILL_CODE } from '../lib/bill';
import { billView } from '../lib/bill-view';
import { venueById } from '../lib/data';
import { billByCode } from '../lib/floor';
import { billTotals } from '../lib/bill';
import { secretKeyFrom } from '../lib/secret-box';
import { refundsOf } from '../lib/refunds-data';
import { venueAsPaid } from '../lib/seller-data';
import { cardPayOffered } from '../lib/stripe-data';
import { partPayStateOf } from '../lib/part-pay-data';
import { tipOfferFor } from '../lib/tip-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return {
    title: translator(localeOf(ctx))('guest.title'),
    robots: { index: false, follow: false },
  };
}

/** The guests' bill (/b/:code, an open route): no account needed, nothing about other guests. */
export default async function BillPage({ ctx, params }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const code = params.code ?? '';
  const bill = ctx.db && BILL_CODE.test(code) ? await billByCode(ctx.db, code) : null;
  const current = bill && ctx.db ? await venueById(ctx.db, bill.venueId) : null;
  if (!bill || !current)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('guest.goneTitle')}</h1>
        <p>{t('guest.goneBody')}</p>
      </section>
    );
  // A paid bill is shown with the name, currency and tip settings of the day it was paid.
  const { venue } = await venueAsPaid(ctx.db!, current, bill);
  const cardPay =
    bill.status === 'open' &&
    (await cardPayOffered(
      ctx.db!,
      venue,
      billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total,
      secretKeyFrom() !== null,
    ));
  const part = cardPay
    ? await partPayStateOf(ctx.db!, venue, bill.id)
    : { prepaid: 0, minPart: 0, claimed: {} };
  const refund = (await refundsOf(ctx.db!, venue.id, [bill.id])).get(bill.id);
  return (
    <>
      {refund ? (
        <p role="status" className="mb-3 rounded-md border border-red-700 p-3 font-semibold">
          {translator(localeOf(ctx), 'receipt')('refundedOn', {
            date: formatDateTime(refund.at, ctx.timeZone || 'UTC', 'datetime', localeOf(ctx)),
          })}
        </p>
      ) : null}
      <GuestBill
        initialPrepaid={part.prepaid}
        initialClaimed={part.claimed}
        minPart={part.minPart}
        initial={billView(bill, venue)}
        initialTipOffer={await tipOfferFor(ctx.db!, venue, bill, secretKeyFrom() !== null)}
        initialCardPay={cardPay}
        venueName={venue.name}
        currency={venue.currency}
        decimals={venue.decimals}
        tips={venue.tips}
        joinUrl={`${ctx.hostUrl}/?utm_source=venue&utm_medium=bill#account`}
      />
    </>
  );
}
