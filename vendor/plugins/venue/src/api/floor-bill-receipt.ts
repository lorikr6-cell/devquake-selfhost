import { formatDateTime, isLocale, isTimeZone } from '@devquake/ui';
import { billTotals } from '../lib/bill';
import { billOfVenue, issuePrebill } from '../lib/floor';
import { floorApi, mayBook } from '../lib/floor-api';
import { zoneOf } from '../lib/happy-data';
import { HttpError } from '../lib/http';
import { translator, localeOf } from '../i18n';
import { formatMinor } from '../lib/model';
import { prebillOf, receiptLines, serialOf } from '../lib/receipt';
import { receiptText } from '../lib/receipt-text';
import { refundsOf } from '../lib/refunds-data';
import { venueAsPaid } from '../lib/seller-data';

// GET /api/floor/bills/:id/receipt?lang=de&tz=Europe/Bucharest: the bill (or the payment note once paid) as 32-column plain text for the
// waiter's phone to share or print. Owner, managers and waiters (never kitchen or bar). `lang` is the app's language.
export const GET = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (!mayBook(actor)) throw new HttpError(403, 'notWaiter');
  let bill = await billOfVenue(db, venue.id, Number(params.id));
  if (!bill) throw new HttpError(404, 'notFound');
  // An unpaid bill gets its number the first time it is shared or printed.
  if (
    bill.status === 'open' &&
    bill.prebillNo === null &&
    (await issuePrebill(db, venue.id, bill.id))
  )
    bill = (await billOfVenue(db, venue.id, bill.id)) ?? bill;
  const { venue: seller } = await venueAsPaid(db, venue, bill);
  const asked = new URL(request.url).searchParams.get('lang');
  const locale = isLocale(asked) ? asked : localeOf(ctx);
  const t = translator(locale, 'receipt');
  // The venue's own zone, else the phone's (`tz`): a phone sends no time zone cookie, so without it the note
  // would be in UTC while the website's note is in the viewer's time.
  const phoneZone = new URL(request.url).searchParams.get('tz');
  const tz =
    (await zoneOf(db, venue.id).catch(() => null)) ||
    (isTimeZone(phoneZone) ? phoneZone : ctx.timeZone) ||
    'UTC';
  const totals = billTotals(bill.lines, seller.tips, bill.tip, bill.discount);
  const money = (m: number) => `${formatMinor(m, seller.decimals)} ${seller.currency}`;
  const inMoney = totals.total - bill.giftMinor;
  const payments = (
    bill.pay
      ? (['cash', 'card', 'other'] as const).map((m) => ({ method: m, amount: bill.pay![m] }))
      : bill.payment && inMoney > 0
        ? [{ method: bill.payment, amount: inMoney }]
        : []
  ).filter((p) => p.amount > 0);
  const paid = bill.status === 'final';
  const refund = (await refundsOf(db, venue.id, [bill.id])).get(bill.id);
  const text = receiptText(
    {
      venueName: seller.name,
      country: seller.country,
      legal: seller.legal,
      paid,
      serial:
        paid && bill.receiptNo !== null ? serialOf(seller.legal.prefix, bill.receiptNo) : null,
      prebill: bill.prebillNo === null ? null : prebillOf(seller.legal.prefix, bill.prebillNo),
      date: formatDateTime(bill.finalizedAt ?? new Date(), tz, 'datetime', locale),
      table: bill.tableName,
      noTable: bill.tableId === null,
      waiter: bill.waiterName,
      reservation: bill.reservation,
      lines: receiptLines(bill.lines),
      subtotal: totals.subtotal,
      discount: totals.discount,
      net: totals.net,
      vat: totals.vat,
      gross: totals.gross,
      tip: totals.tip,
      total: totals.total,
      gift:
        bill.giftMinor > 0
          ? { amount: bill.giftMinor, tail: bill.giftCode ? bill.giftCode.slice(-4) : null }
          : null,
      payments,
      refund: refund
        ? {
            date: formatDateTime(refund.at, tz, 'datetime', locale),
            due: refund.due,
            amount: refund.amountMinor,
          }
        : null,
    },
    t,
    money,
    (m) => formatMinor(m, seller.decimals),
  );
  return { text, paid };
});
