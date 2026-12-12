'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@devquake/ui';
import type { BillView } from '../lib/bill-view';
import { formatMinor, parsePrice, type TipSettings } from '../lib/model';
import type { TipOffer } from '../lib/tip-later';
import { availableQty, itemsAmount, type Selection } from '../lib/part-items';
import { useVisibleInterval } from './floor-view';

/**
 * The guests' bill (no account needed): everything ordered, what was brought and what is still
 * coming, the VAT, a tip as the venue set it up, and the total; refreshed while it is open.
 */
export function GuestBill({
  initial,
  initialCardPay,
  initialPrepaid,
  initialClaimed = {},
  minPart,
  initialTipOffer,
  venueName,
  currency,
  decimals,
  tips,
  joinUrl,
}: {
  initial: BillView;
  initialCardPay: boolean;
  /** What guests already paid online in parts, and the smallest part Stripe takes. */
  initialPrepaid: number;
  /** Items other guests already pay for (line id to quantity). */
  initialClaimed?: Selection;
  minPart: number;
  /** A tip may be left after paying (24 hours); null when not. */
  initialTipOffer: (TipOffer & { thanks: boolean }) | null;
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
  const [prepaid, setPrepaid] = useState(initialPrepaid);
  const [claimed, setClaimed] = useState<Selection>(initialClaimed);
  const [picked, setPicked] = useState<Selection>({});
  const [guests, setGuests] = useState(2);
  const [shareTyped, setShareTyped] = useState('');
  const [opening, setOpening] = useState(false);
  const [tipOffer, setTipOffer] = useState(initialTipOffer);
  const [tipTyped, setTipTyped] = useState('');
  const [tipBusy, setTipBusy] = useState(false);
  const [tipBack, setTipBack] = useState(false);
  // Back from Stripe's page (?paid=1): the bill closes when Stripe's signed message arrives, usually in seconds.
  const [returned, setReturned] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setReturned(q.get('paid') === '1');
    setTipBack(q.get('tip') === '1');
  }, []);
  const [bill, setBill] = useState(initial);
  const [error, setError] = useState('');
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  const open = bill.status === 'open';

  const reload = useCallback(async () => {
    if (!open) return;
    const res = await fetch(`/api/guest/${bill.code}`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as {
        bill: BillView;
        cardPay?: boolean;
        prepaid?: number;
        claimed?: Selection;
      };
      setBill(data.bill);
      setCardPay(data.cardPay === true);
      setPrepaid(data.prepaid ?? 0);
      setClaimed(data.claimed ?? {});
    }
  }, [bill.code, open]);
  useVisibleInterval(reload, returned ? 4_000 : 15_000);

  async function leaveTip(amountMinor: number | null) {
    if (amountMinor === null) {
      setError(tc('tipInvalid'));
      return;
    }
    setError('');
    setTipBusy(true);
    const res = await fetch(`/api/guest-tip/${bill.code}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountMinor }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (res?.ok && data?.url?.startsWith('https://checkout.stripe.com/')) {
      window.location.href = data.url;
      return;
    }
    setTipBusy(false);
    setError(data?.error || t('failed'));
  }

  /** Pays the whole bill (nobody has paid a share yet), with an amount a share of it, or the items chosen. */
  async function payByCard(amountMinor?: number | null, items?: Selection) {
    if (amountMinor === null) {
      setError(tc('partBad'));
      return;
    }
    setError('');
    setOpening(true);
    const res = await (
      amountMinor === undefined && !items
        ? fetch(`/api/guest-pay/${bill.code}`, { method: 'POST' })
        : fetch(`/api/guest-pay-part/${bill.code}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(items ? { items } : { amountMinor }),
          })
    ).catch(() => null);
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
  const remaining = Math.max(0, tot.total - prepaid);
  const share = Math.min(Math.ceil(tot.total / guests), remaining);
  const canPay = remaining >= minPart;
  const chosen = Object.fromEntries(Object.entries(picked).filter(([, q]) => q > 0));
  const itemsCost = Object.keys(chosen).length
    ? itemsAmount({
        lines: bill.lines,
        claimed,
        selection: chosen,
        total: tot.total,
        remaining,
      })
    : null;
  const step = (id: number, free: number, by: number) =>
    setPicked((p) => ({ ...p, [id]: Math.max(0, Math.min(free, (p[id] ?? 0) + by)) }));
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
        {open && prepaid > 0 ? (
          <div className="space-y-1 pt-1">
            <p className="text-green-700 dark:text-green-400">
              {tc('paidSoFar', { amount: money(prepaid) })}
            </p>
            <p className="text-lg font-semibold">
              {tc('stillToPay', { amount: money(remaining) })}
            </p>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </section>
      {!open && tipOffer ? (
        <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <h2 className="font-semibold">{tc('tipTitle')}</h2>
          {tipBack || tipOffer.thanks ? (
            <p role="status" className="rounded-lg bg-green-50 p-3 dark:bg-green-950/30">
              {tc('tipThanks')}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {tipOffer.choices.map((c) => (
              <button
                key={c.amount}
                type="button"
                disabled={tipBusy}
                onClick={() => void leaveTip(c.amount)}
                className="rounded-full border border-ink/20 px-3 py-1 dark:border-paper/20"
              >
                {c.percent === null ? '' : `${c.percent / 100} % · `}
                {money(c.amount)}
              </button>
            ))}
          </div>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void leaveTip(parsePrice(tipTyped, decimals));
            }}
          >
            <input
              inputMode="decimal"
              aria-label={tc('tipCustom')}
              placeholder={tc('tipCustom')}
              value={tipTyped}
              onChange={(e) => setTipTyped(e.target.value)}
              className="w-32 rounded-lg border border-ink/20 bg-transparent px-3 py-1.5 dark:border-paper/20"
            />
            <span>{currency}</span>
            <button
              type="submit"
              disabled={tipBusy || !tipTyped}
              className="rounded-lg bg-quake px-3 py-1.5 font-semibold text-white disabled:opacity-60"
            >
              {tc('tipSend')}
            </button>
          </form>
          <p className="text-xs text-ink/60 dark:text-paper/60">{tc('tipNote')}</p>
        </section>
      ) : null}
      {open && returned ? (
        <p role="status" className="rounded-lg bg-green-50 p-3 dark:bg-green-950/30">
          {tc('processing')}
        </p>
      ) : null}
      {open && cardPay && canPay ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <button
              type="button"
              disabled={opening}
              onClick={() => void payByCard(prepaid > 0 ? remaining : undefined)}
              className="w-full rounded-lg bg-quake px-4 py-3 text-lg font-semibold text-white disabled:opacity-60"
            >
              {opening
                ? tc('paying')
                : prepaid > 0
                  ? tc('payRest', { amount: money(remaining) })
                  : `${tc('pay')} · ${money(tot.total)}`}
            </button>
            <p className="text-xs text-ink/60 dark:text-paper/60">{tc('secureNote')}</p>
          </div>
          <details className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
            <summary className="cursor-pointer font-medium">{tc('shareTitle')}</summary>
            <div className="mt-3 space-y-3">
              <label className="flex flex-wrap items-center gap-2 text-sm">
                {tc('shareGuestsQ')}
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="rounded-lg border border-ink/20 bg-transparent px-2 py-1 dark:border-paper/20"
                >
                  {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={opening || share < minPart}
                onClick={() => void payByCard(share)}
                className="w-full rounded-lg bg-quake px-4 py-2 font-semibold text-white disabled:opacity-60"
              >
                {tc('shareSend', { amount: money(share) })}
              </button>
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void payByCard(parsePrice(shareTyped, decimals));
                }}
              >
                <input
                  inputMode="decimal"
                  aria-label={tc('shareCustom')}
                  placeholder={tc('shareCustom')}
                  value={shareTyped}
                  onChange={(e) => setShareTyped(e.target.value)}
                  className="w-32 rounded-lg border border-ink/20 bg-transparent px-3 py-1.5 dark:border-paper/20"
                />
                <span>{currency}</span>
                <button
                  type="submit"
                  disabled={opening || !shareTyped}
                  className="rounded-lg border border-quake px-3 py-1.5 font-semibold text-quake disabled:opacity-60"
                >
                  {tc('shareCustomSend')}
                </button>
              </form>
              <p className="text-xs text-ink/60 dark:text-paper/60">{tc('shareNote')}</p>
            </div>
          </details>
          <details className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
            <summary className="cursor-pointer font-medium">{tc('itemsTitle')}</summary>
            <div className="mt-3 space-y-3">
              <p className="text-sm text-ink/70 dark:text-paper/70">{tc('itemsHelp')}</p>
              <ul className="divide-y divide-ink/10 dark:divide-paper/10">
                {bill.lines.map((l) => {
                  const free = availableQty(l, claimed);
                  const n = picked[l.id] ?? 0;
                  return (
                    <li key={l.id} className="flex items-center gap-2 py-1.5 text-sm">
                      <span className="flex-1">
                        {l.name}
                        {free < l.qty ? (
                          <span className="ml-2 text-xs text-ink/60 dark:text-paper/60">
                            {free === 0
                              ? tc('itemsTaken')
                              : tc('itemsSome', { count: l.qty - free })}
                          </span>
                        ) : null}
                      </span>
                      <span className="tabular-nums text-ink/70 dark:text-paper/70">
                        {money(l.priceMinor)}
                      </span>
                      <button
                        type="button"
                        aria-label={tc('itemsLess')}
                        title={tc('itemsLess')}
                        disabled={n === 0}
                        onClick={() => step(l.id, free, -1)}
                        className="grid size-8 place-items-center rounded-full border border-ink/20 disabled:opacity-30 dark:border-paper/20"
                      >
                        −
                      </button>
                      <span className="w-5 text-center tabular-nums">{n}</span>
                      <button
                        type="button"
                        aria-label={tc('itemsMore')}
                        title={tc('itemsMore')}
                        disabled={n >= free}
                        onClick={() => step(l.id, free, 1)}
                        className="grid size-8 place-items-center rounded-full border border-ink/20 disabled:opacity-30 dark:border-paper/20"
                      >
                        +
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                disabled={opening || itemsCost === null || itemsCost < minPart}
                onClick={() => void payByCard(undefined, chosen)}
                className="w-full rounded-lg bg-quake px-4 py-2 font-semibold text-white disabled:opacity-60"
              >
                {itemsCost === null
                  ? tc('itemsNone')
                  : tc('itemsSend', { amount: money(itemsCost) })}
              </button>
            </div>
          </details>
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
