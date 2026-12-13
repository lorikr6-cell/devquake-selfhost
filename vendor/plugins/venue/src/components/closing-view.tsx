'use client';

import { PrintButton } from './print-button';
import { navButton } from '../lib/ui-classes';
import { useState } from 'react';
import { Link, formatDateTime, useLocale, useT } from '@devquake/ui';
import { formatMinor, parsePrice } from '../lib/model';
import { splitVoids } from '../lib/refunds';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

interface ClosingData {
  day: string;
  closedBy: string;
  closedAt: string;
  float: number;
  counted: number;
  expected: number;
  difference: number;
  gross: number;
  tip: number;
  bills: number;
  discount: number;
  voided: number;
  note: string | null;
}

interface Report {
  day: string;
  totals: {
    bills: number;
    gross: number;
    net: number;
    tip: number;
    cash: number;
    card: number;
    other: number;
    discount: number;
    giftSold: number;
    giftUsed: number;
  };
  voids: {
    tableName: string | null;
    name: string;
    qty: number;
    amount: number;
    reason: string;
    by: string;
  }[];
  vat: { rate: number; gross: number; net: number; vat: number }[];
  openBills: number;
  closing: ClosingData | null;
  online?: { count: number; amountMinor: number; tipsMinor: number };
}

interface Data {
  report: Report;
  recent: ClosingData[];
}

/** The day's takings and the cash count; closing again replaces the record. */
export function ClosingView({
  initial,
  today,
  currency,
  decimals,
  timeZone,
}: {
  initial: Data;
  today: string;
  currency: string;
  decimals: number;
  timeZone: string;
}) {
  const t = useT('closing');
  const tg = useT('gift');
  const tcard = useT('cardpay');
  const locale = useLocale();
  const [data, setData] = useState(initial);
  const { report } = data;
  const [float, setFloat] = useState(
    report.closing ? formatMinor(report.closing.float, decimals) : '',
  );
  const [counted, setCounted] = useState(
    report.closing ? formatMinor(report.closing.counted, decimals) : '',
  );
  const [note, setNote] = useState(report.closing?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  const signed = (m: number) => `${m > 0 ? '+' : ''}${formatMinor(m, decimals)} ${currency}`;

  const floorMinor = float.trim() === '' ? 0 : parsePrice(float, decimals);
  const countedMinor = parsePrice(counted, decimals);
  const expected = (floorMinor ?? 0) + report.totals.cash;
  const diff = countedMinor === null ? null : countedMinor - expected;

  async function close() {
    if (floorMinor === null || countedMinor === null) {
      setMessage({ text: t('badAmount'), ok: false });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const r = await call<{ report: Report }>(
        '/api/floor/closing',
        'POST',
        { day: report.day, floatMinor: floorMinor, countedMinor, note },
        t('failed'),
      );
      setData({
        report: r.report,
        recent: [
          r.report.closing!,
          ...data.recent.filter((c) => c.day !== r.report.closing!.day),
        ].slice(0, 14),
      });
      setMessage({ text: t('closed'), ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  const row = 'flex justify-between gap-3';
  const split = splitVoids(report.voids);
  return (
    <div className="space-y-6">
      <form method="get" className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm font-medium">
          {t('day')}
          <input
            type="date"
            name="day"
            defaultValue={report.day}
            max={today}
            className={fieldClass}
          />
        </label>
        <button type="submit" className="rounded-md border border-ink/20 px-3 py-2 text-sm">
          {t('show')}
        </button>
      </form>

      {report.closing ? (
        <p className="rounded-lg bg-green-50 p-3 text-sm dark:bg-green-950/30">
          ✓{' '}
          {t('closedBy', {
            name: report.closing.closedBy,
            when: formatDateTime(report.closing.closedAt, timeZone, 'datetime', locale),
          })}
        </p>
      ) : null}
      {report.openBills > 0 ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {t('openBills', { count: report.openBills })}
        </p>
      ) : null}

      {report.totals.giftSold > 0 || report.totals.giftUsed > 0 ? (
        <section className="space-y-1">
          <h2 className="font-semibold">{tg('closingTitle')}</h2>
          <p className={`${row} text-sm`}>
            <span>{tg('closingSold')}</span>
            <span className="tabular-nums">{money(report.totals.giftSold)}</span>
          </p>
          <p className={`${row} text-sm`}>
            <span>{tg('closingUsed')}</span>
            <span className="tabular-nums">{money(report.totals.giftUsed)}</span>
          </p>
        </section>
      ) : null}

      {report.online && report.online.count > 0 ? (
        <section className="space-y-1">
          <h2 className="font-semibold">{tcard('closingTitle')}</h2>
          <p className={`${row} text-sm`}>
            <span>
              {tcard('closingLine', {
                count: report.online.count,
                amount: money(report.online.amountMinor),
              })}
            </span>
          </p>
          {report.online.tipsMinor > 0 ? (
            <p className="text-sm">
              {tcard('closingTips', { amount: money(report.online.tipsMinor) })}
            </p>
          ) : null}
          <p className="text-xs text-ink/60 dark:text-paper/60">{tcard('closingNote')}</p>
        </section>
      ) : null}

      <section className="space-y-1">
        <h2 className="font-semibold">{t('takings')}</h2>
        {report.totals.bills === 0 ? (
          <p className="text-ink/70 dark:text-paper/70">{t('noSales')}</p>
        ) : (
          <>
            <p className={row}>
              <span>{t('payments', { count: report.totals.bills })}</span>
              <span className="tabular-nums">{money(report.totals.gross)}</span>
            </p>
            <p className={row}>
              <span>{t('net')}</span>
              <span className="tabular-nums">{money(report.totals.net)}</span>
            </p>
            <p className={row}>
              <span>{t('tips')}</span>
              <span className="tabular-nums">{money(report.totals.tip)}</span>
            </p>
            <p className={row}>
              <span>{t('discounts')}</span>
              <span className="tabular-nums">{money(report.totals.discount)}</span>
            </p>
            <p className={row}>
              <span>{t('voids')}</span>
              <span className="tabular-nums">{money(split.voided)}</span>
            </p>
            {split.refunded > 0 ? (
              <p className={row}>
                <span>{t('refunds')}</span>
                <span className="tabular-nums">{money(split.refunded)}</span>
              </p>
            ) : null}
            <h3 className="pt-2 text-sm font-semibold">{t('byMethod')}</h3>
            {(['cash', 'card', 'other'] as const).map((m) => (
              <p key={m} className={`${row} text-sm`}>
                <span>{t(`method.${m}`)}</span>
                <span className="tabular-nums">{money(report.totals[m])}</span>
              </p>
            ))}
            <h3 className="pt-2 text-sm font-semibold">{t('byVat')}</h3>
            {report.vat.length ? (
              report.vat.map((v) => (
                <p key={v.rate} className={`${row} text-sm`}>
                  <span>{t('vatRate', { rate: v.rate / 100 })}</span>
                  <span className="tabular-nums">
                    {t('vatLine', { net: money(v.net), vat: money(v.vat) })}
                  </span>
                </p>
              ))
            ) : (
              <p className="text-sm text-ink/70 dark:text-paper/70">{t('noVat')}</p>
            )}
            <p className="pt-1 text-xs text-ink/60 dark:text-paper/60">{t('tipsNote')}</p>
          </>
        )}
      </section>

      {(
        [
          ['voidList', split.voids],
          ['refundList', split.refunds],
        ] as const
      ).map(([title, list]) =>
        list.length ? (
          <section key={title} className="space-y-1">
            <h2 className="font-semibold">{t(title)}</h2>
            <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 text-sm dark:divide-paper/10 dark:border-paper/10">
              {list.map((v, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 p-3">
                  <span>
                    {v.qty}× {v.name}
                    {v.tableName ? ` · ${v.tableName}` : ''} — “{v.reason}” ({v.by})
                  </span>
                  <span className="tabular-nums">{money(v.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}

      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('cash')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {t('float')}
            <input
              inputMode="decimal"
              value={float}
              onChange={(e) => setFloat(e.target.value)}
              placeholder={formatMinor(0, decimals)}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium">
            {t('counted')}
            <input
              inputMode="decimal"
              value={counted}
              onChange={(e) => setCounted(e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
        <p className={row}>
          <span>{t('expected')}</span>
          <span className="tabular-nums">{money(expected)}</span>
        </p>
        {diff !== null ? (
          <p
            className={`${row} font-semibold ${
              diff === 0
                ? 'text-green-700 dark:text-green-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
          >
            <span>{diff === 0 ? t('balanced') : diff > 0 ? t('over') : t('short')}</span>
            <span className="tabular-nums">{diff === 0 ? '' : signed(diff)}</span>
          </p>
        ) : null}
        <label className="block text-sm font-medium">
          {t('note')}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            className={fieldClass}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            disabled={busy}
            className={primaryButton}
            onClick={() => void close()}
          >
            {report.closing ? t('closeAgain') : t('close')}
          </button>
          <PrintButton label={t('print')} />
          <Status message={message} />
        </div>
      </section>

      {data.recent.length ? (
        <section className="space-y-2">
          <h2 className="font-semibold">{t('recent')}</h2>
          <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 text-sm dark:divide-paper/10 dark:border-paper/10">
            {data.recent.map((c) => (
              <li key={c.day} className="flex flex-wrap items-baseline justify-between gap-2 p-3">
                <Link href={`/closing?day=${c.day}`} className="font-medium underline">
                  {c.day}
                </Link>
                <span className="tabular-nums">{money(c.gross)}</span>
                <span
                  className={`tabular-nums ${c.difference === 0 ? '' : 'text-amber-700 dark:text-amber-400'}`}
                >
                  {c.difference === 0 ? t('balanced') : signed(c.difference)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-sm print:hidden">
        <Link href="/floor" className={navButton}>
          ← {t('backToFloor')}
        </Link>
      </p>
    </div>
  );
}
