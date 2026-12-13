import { cookies, headers } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { formatDateTime, Link } from '@devquake/ui';
import { AutoPrint } from '../components/auto-print';
import { PrintButton } from '../components/print-button';
import { ReceiptPaper } from '../components/receipt-paper';
import { localeOf, translator } from '../i18n';
import { billTotals } from '../lib/bill';
import { billOfVenue, issuePrebill } from '../lib/floor';
import { floorActor, mayBook } from '../lib/floor-api';
import { zoneOf } from '../lib/happy-data';
import { logoOf } from '../lib/logo-data';
import { formatMinor } from '../lib/model';
import {
  missingLegal,
  prebillOf,
  receiptLines,
  regLabelKey,
  serialOf,
  taxLabelKey,
} from '../lib/receipt';
import { refundsOf } from '../lib/refunds-data';
import { venueAsPaid } from '../lib/seller-data';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('receipt.title'), robots: { index: false } };
}

/**
 * The bill to print for a guest (/receipt/:id): ONLY the payment note, not the web page. Before payment it
 * is the bill to pay; after payment it carries the serial number. It is made for a narrow (80 mm) printer
 * roll and also prints on A4. It is not a fiscal receipt (the venue's certified till issues that).
 */
export default async function ReceiptPage({ ctx, params, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale, 'receipt');
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const id = Number(params.id);
  if (!found || !ctx.db || !found.actor || !mayBook(found.actor)) return <p>{t('staffOnly')}</p>;
  const { actor } = found;
  let { venue } = found;
  let bill = Number.isSafeInteger(id) ? await billOfVenue(ctx.db, venue.id, id) : null;
  if (!bill) return <p>{t('gone')}</p>;
  // An unpaid bill gets its own number the first time it is opened to print (the same on every reprint); a
  // browser's prefetch of the link does not count, or numbers would be used up by nobody printing.
  const h = await headers();
  const prefetch = h.has('next-router-prefetch') || /prefetch/i.test(h.get('sec-purpose') ?? '');
  if (bill.status === 'open' && bill.prebillNo === null && !prefetch)
    if (await issuePrebill(ctx.db, venue.id, bill.id))
      bill = (await billOfVenue(ctx.db, venue.id, bill.id)) ?? bill;

  // A paid bill's note shows the seller as it was when it was paid.
  const current = await logoOf(ctx.db, venue.id).catch(() => null);
  const asPaidNow = await venueAsPaid(ctx.db, venue, bill, current);
  venue = asPaidNow.venue;
  const logo = asPaidNow.logo;
  const tz = (await zoneOf(ctx.db, venue.id).catch(() => null)) || ctx.timeZone || 'UTC';
  const totals = billTotals(bill.lines, venue.tips, bill.tip, bill.discount);
  const lines = receiptLines(bill.lines);
  const refund = (await refundsOf(ctx.db, venue.id, [bill.id])).get(bill.id) ?? null;
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  const rate = (bp: number) => `${bp / 100} %`;
  const paid = bill.status === 'final';
  // Opened by the table's screen because the guests just paid online (table-view.tsx).
  const justPaid = paid && (await searchParams).print === '1';
  const l = venue.legal;
  const missing = missingLegal(l);
  const inMoney = totals.total - bill.giftMinor;
  const at = bill.finalizedAt ?? new Date();
  const row = 'flex justify-between gap-2';
  const mayFix = actor.role === 'owner' || actor.role === 'manager';

  return (
    <div className="mx-auto w-[80mm] max-w-full space-y-3">
      <style>{`
        @page { size: 80mm auto; margin: 0; }
        @media print {
          html, body { width: 80mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
          /* Print the sheet and nothing else: hide every element that is neither the sheet, inside it, nor around it. */
          body *:not(.receipt-sheet):not(.receipt-sheet *):not(:has(.receipt-sheet)) { display: none !important; }
          body *:has(.receipt-sheet) { margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; width: auto !important; max-width: none !important; box-shadow: none !important; }
          .receipt-sheet { width: 80mm !important; padding: 3mm !important; box-shadow: none !important; }
        }
      `}</style>
      <ReceiptPaper />
      {justPaid ? <AutoPrint /> : null}

      <div className="no-print space-y-2 font-sans text-sm">
        {justPaid ? (
          <p role="status" className="rounded-md bg-green-50 p-2 dark:bg-green-950/30">
            ✓ {translator(locale, 'cardpay')('paidOnline')}
          </p>
        ) : null}
        <div className="flex items-center gap-3">
          <PrintButton label={t('print')} />
          <Link href="/floor" className="underline">
            ← {t('back')}
          </Link>
        </div>
        {missing.length > 0 ? (
          <p className="rounded-md bg-amber-50 p-2 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            {t('missing', {
              fields: missing
                .map((f) =>
                  t(
                    f === 'taxId'
                      ? taxLabelKey(venue.country)
                      : f === 'legalName'
                        ? 'legalName'
                        : 'address',
                  ),
                )
                .join(', '),
            })}{' '}
            {mayFix ? (
              <Link href="/settings" className="underline">
                {t('fill')}
              </Link>
            ) : (
              t('askOwner')
            )}
          </p>
        ) : null}
      </div>

      {/* The sheet is white paper with black text on screen too, whatever the page theme (dark mode). */}
      <div className="receipt-sheet space-y-3 bg-white p-3 font-mono text-xs leading-snug text-black shadow print:p-0 print:shadow-none">
        <header className="space-y-0.5 text-center">
          {logo ? (
            // The owner's own small picture (a data address): printed in black and white for a receipt printer.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt=""
              className="mx-auto mb-1.5 max-h-16 w-auto grayscale contrast-125"
            />
          ) : null}
          <p className="text-sm font-bold">{l.legalName || venue.name}</p>
          {l.legalName && l.legalName !== venue.name ? <p>{venue.name}</p> : null}
          {l.address ? <p>{l.address}</p> : null}
          {l.taxId ? (
            <p>
              {t(taxLabelKey(venue.country))}: {l.taxId}
            </p>
          ) : null}
          {l.regNo ? (
            <p>
              {t(regLabelKey(venue.country))}: {l.regNo}
            </p>
          ) : null}
          {l.phone ? <p>{l.phone}</p> : null}
        </header>

        <div className="border-y border-dashed border-black py-1.5 text-center">
          <p className="text-sm font-bold uppercase">{paid ? t('titlePaid') : t('titleOpen')}</p>
          {paid && bill.receiptNo !== null ? (
            <p>
              {t('serial')}: {serialOf(l.prefix, bill.receiptNo)}
            </p>
          ) : null}
          {bill.prebillNo !== null ? (
            <p>
              {t('prebill')}: {prebillOf(l.prefix, bill.prebillNo)}
            </p>
          ) : null}
          <p>
            {t('date')}: {formatDateTime(at, tz, 'datetime', locale)}
          </p>
        </div>

        <div className="space-y-0.5">
          {bill.tableName ? (
            <p>{bill.tableId === null ? bill.tableName : `${t('table')}: ${bill.tableName}`}</p>
          ) : null}
          {bill.waiterName ? (
            <p>
              {t('waiter')}: {bill.waiterName}
            </p>
          ) : null}
          {bill.reservation ? (
            <p>
              {t('reservation', { time: bill.reservation.time, party: bill.reservation.party })}
            </p>
          ) : null}
        </div>

        <ul className="space-y-1.5 border-t border-dashed border-black pt-1.5">
          {lines.map((x, i) => (
            <li key={i}>
              <div className={`${row} font-bold`}>
                <span>{x.name}</span>
                <span className="whitespace-nowrap">{money(x.gross)}</span>
              </div>
              <div className={`${row} opacity-80`}>
                <span>
                  {x.qty} × {formatMinor(x.unitGross, venue.decimals)}
                </span>
                <span className="whitespace-nowrap">
                  {t('net')} {formatMinor(x.net, venue.decimals)} · {t('vat')} {rate(x.vatRate)}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-0.5 border-t border-dashed border-black pt-1.5">
          {totals.discount > 0 ? (
            <>
              <p className={row}>
                <span>{t('subtotal')}</span>
                <span>{money(totals.subtotal)}</span>
              </p>
              <p className={row}>
                <span>{t('discount')}</span>
                <span>−{money(totals.discount)}</span>
              </p>
            </>
          ) : null}
          <p className={row}>
            <span>{t('netTotal')}</span>
            <span>{money(totals.net)}</span>
          </p>
          {totals.vat.map((v) => (
            <p key={v.rate} className={row}>
              <span>
                {t('vat')} {rate(v.rate)} ({t('on')} {formatMinor(v.net, venue.decimals)})
              </span>
              <span>{money(v.vat)}</span>
            </p>
          ))}
          <p className={row}>
            <span>{t('grossTotal')}</span>
            <span>{money(totals.gross)}</span>
          </p>
          {totals.tip > 0 ? (
            <p className={row}>
              <span>{t('tip')}</span>
              <span>{money(totals.tip)}</span>
            </p>
          ) : null}
        </div>

        <p className={`${row} border-y border-black py-1 text-sm font-bold`}>
          <span>{t('grand')}</span>
          <span>{money(totals.total)}</span>
        </p>

        {paid ? (
          <div className="space-y-0.5">
            {bill.giftMinor > 0 ? (
              <p className={row}>
                <span>
                  {t('giftCard')}
                  {bill.giftCode ? ` …${bill.giftCode.slice(-4)}` : ''}
                </span>
                <span>{money(bill.giftMinor)}</span>
              </p>
            ) : null}
            {(bill.pay
              ? (['cash', 'card', 'other'] as const).map((m) => [m, bill.pay![m]] as const)
              : bill.payment && inMoney > 0
                ? ([[bill.payment, inMoney]] as const)
                : []
            )
              .filter(([, amount]) => amount > 0)
              .map(([m, amount]) => (
                <p key={m} className={row}>
                  <span>{t(m)}</span>
                  <span>{money(amount)}</span>
                </p>
              ))}
          </div>
        ) : null}

        {refund ? (
          <div className="border-y-2 border-black py-1 text-center">
            <p className="text-sm font-bold uppercase">{t('refunded')}</p>
            <p className={row}>
              <span>
                {t('refundedOn', { date: formatDateTime(refund.at, tz, 'datetime', locale) })}
              </span>
              <span className="whitespace-nowrap">
                −{money(refund.amountMinor || totals.total)}
              </span>
            </p>
            {refund.due ? <p>{t('refundDue')}</p> : null}
          </div>
        ) : null}

        <footer className="space-y-1 border-t border-dashed border-black pt-1.5 text-center">
          <p>{t('notFiscal')}</p>
          {l.footer ? <p>{l.footer}</p> : null}
          <p>{t('thanks')}</p>
        </footer>
      </div>
    </div>
  );
}
