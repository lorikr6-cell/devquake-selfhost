'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@devquake/ui';
import type { BillView } from '../lib/bill-view';
import { formatMinor, type TipSettings } from '../lib/model';
import { useVisibleInterval } from './floor-view';

/**
 * The guests' bill (no account needed): everything ordered, what was brought and what is still
 * coming, the VAT, a tip as the venue set it up, and the total; refreshed while it is open.
 */
export function GuestBill({
  initial,
  initialCardPay,
  venueName,
  currency,
  decimals,
  tips,
  joinUrl,
}: {
  initial: BillView;
  initialCardPay: boolean;
  venueName: string;
  currency: string;
  decimals: number;
  tips: TipSettings;
  joinUrl: string;
}) {
  const t = useT('guest');
  const td = useT('discount');
  const tc = useT('cardpay');
  const [cardPay, setCardPay] = useState(initialCardPay);
  const [opening, setOpening] = useState(false);
  // Back from Stripe's page (?paid=1): the bill closes when Stripe's signed message arrives, usually in seconds.
  const [returned, setReturned] = useState(false);
  useEffect(() => {
    setReturned(new URLSearchParams(window.location.search).get('paid') === '1');
  }, []);
  const [bill, setBill] = useState(initial);
  const [error, setError] = useState('');
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  const open = bill.status === 'open';

  const reload = useCallback(async () => {
    if (!open) return;
    const res = await fetch(`/api/guest/${bill.code}`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { bill: BillView; cardPay?: boolean };
      setBill(data.bill);
      setCardPay(data.cardPay === true);
    }
  }, [bill.code, open]);
  useVisibleInterval(reload, returned ? 4_000 : 15_000);

  async function payByCard() {
    setError('');
    setOpening(true);
    const res = await fetch(`/api/guest-pay/${bill.code}`, { method: 'POST' }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (res?.ok && data?.url?.startsWith('https://checkout.stripe.com/')) {
      window.location.href = data.url;
      return;
    }
    setOpening(false);
    setError(data?.error || t('failed'));
  }

  async function chooseTip(percent: number | null, fixed: boolean) {
    setError('');
    const res = await fetch(`/api/guest/${bill.code}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ percent, fixed }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      bill?: BillView;
      error?: string;
    } | null;
    if (res?.ok && data?.bill) setBill(data.bill);
    else setError(data?.error || t('failed'));
  }

  const tot = bill.totals;
  return (
    <article className="mx-auto max-w-lg space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold">{venueName}</h1>
        <p className="text-ink/70 dark:text-paper/70">
          {bill.tableName ? t('table', { name: bill.tableName }) : null}
        </p>
        {open ? null : (
          <p className="mt-2 rounded-lg bg-green-50 p-3 font-medium dark:bg-green-950/30">
            ✓ {t('paid')}
          </p>
        )}
      </header>
      <ul className="divide-y divide-ink/10 dark:divide-paper/10">
        {bill.lines.map((l) => (
          <li key={l.id} className="flex items-baseline gap-3 py-2">
            <span className="font-medium">
              {l.qty}× {l.name}
            </span>
            {open ? (
              <span
                className={`text-xs ${l.delivered >= l.qty ? 'text-green-700 dark:text-green-400' : 'text-amber-700 dark:text-amber-400'}`}
              >
                {l.delivered >= l.qty
                  ? `✓ ${t('brought')}`
                  : t('coming', { count: l.qty - l.delivered })}
              </span>
            ) : null}
            <span className="ml-auto tabular-nums">{money(l.priceMinor * l.qty)}</span>
          </li>
        ))}
      </ul>
      <section className="space-y-1 text-sm">
        <p className="flex justify-between">
          <span>{t('subtotal')}</span>
          <span className="tabular-nums">{money(tot.subtotal)}</span>
        </p>
        {tot.discount ? (
          <p className="flex justify-between text-green-700 dark:text-green-400">
            <span>{td('line')}</span>
            <span className="tabular-nums">−{money(tot.discount)}</span>
          </p>
        ) : null}
        {tot.vat.map((v) => (
          <p key={v.rate} className="flex justify-between text-ink/70 dark:text-paper/70">
            <span>{t('vatIncluded', { rate: v.rate / 100 })}</span>
            <span className="tabular-nums">{money(v.vat)}</span>
          </p>
        ))}
        {open && tips.tipMode === 'percent' ? (
          <div className="pt-2">
            <p className="font-medium">{t('tipQuestion')}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {[null, ...tips.tipPercents].map((p) => (
                <button
                  key={p ?? 'none'}
                  type="button"
                  aria-pressed={bill.tip.percent === p}
                  onClick={() => void chooseTip(p, false)}
                  className={`rounded-full border px-3 py-1 ${bill.tip.percent === p ? 'border-quake bg-quake/10 font-medium' : 'border-ink/20 dark:border-paper/20'}`}
                >
                  {p === null ? t('noTip') : `${p / 100} %`}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-ink/60 dark:text-paper/60">{t('tipNote')}</p>
          </div>
        ) : null}
        {open && tips.tipMode === 'fixed' ? (
          <label className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              checked={bill.tip.fixed}
              onChange={(e) => void chooseTip(null, e.target.checked)}
            />
            {t('fixedTip', { amount: money(tips.tipFixedMinor) })}
          </label>
        ) : null}
        {tot.tip ? (
          <p className="flex justify-between">
            <span>{t('tip')}</span>
            <span className="tabular-nums">{money(tot.tip)}</span>
          </p>
        ) : null}
        <p className="flex justify-between border-t border-ink/10 pt-2 text-xl font-bold dark:border-paper/10">
          <span>{t('total')}</span>
          <span className="tabular-nums">{money(tot.total)}</span>
        </p>
        {error ? (
          <p role="alert" className="text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </section>
      {open && returned ? (
        <p role="status" className="rounded-lg bg-green-50 p-3 dark:bg-green-950/30">
          {tc('processing')}
        </p>
      ) : null}
      {open && cardPay ? (
        <div className="space-y-1">
          <button
            type="button"
            disabled={opening}
            onClick={() => void payByCard()}
            className="w-full rounded-lg bg-quake px-4 py-3 text-lg font-semibold text-white disabled:opacity-60"
          >
            {opening ? tc('paying') : `${tc('pay')} · ${money(tot.total)}`}
          </button>
          <p className="text-xs text-ink/60 dark:text-paper/60">{tc('secureNote')}</p>
        </div>
      ) : null}
      <p className="text-xs text-ink/60 dark:text-paper/60">{t('notFiscal')}</p>
      <aside className="rounded-lg border border-quake/30 bg-quake/5 p-4 text-sm">
        <p className="font-medium">{t('joinTitle')}</p>
        <p className="mt-1">{t('joinBody')}</p>
        <a href={joinUrl} className="mt-2 inline-block font-medium text-quake underline">
          {t('joinLink')}
        </a>
      </aside>
    </article>
  );
}
