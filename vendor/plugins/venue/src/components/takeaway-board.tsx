'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatDateTime, Link, useLocale, useT } from '@devquake/ui';
import { formatMinor, parsePrice } from '../lib/model';
import {
  CANCEL_REASON_MAX,
  paidBy,
  type OnlinePay,
  type TakeawaySettings,
  type TakeawayStatus,
} from '../lib/takeaway';
import type { TakeawayOrder } from '../lib/takeaway-data';
import {
  filterOrders,
  isFiltering,
  mergeOrders,
  NO_FILTER,
  PAY_FILTERS,
  type OrderFilter,
  type PayFilter,
} from '../lib/takeaway-filter';
import { call, errorText, fieldClass, primaryButton } from './client';
import { useVisibleInterval } from './floor-view';
import { PaidLabel } from './paid-label';
import { TakeawayPay, type HandoverPayment } from './takeaway-pay';
import { discountedTotal } from '../lib/takeaway-money';
import { refundTenders, type Tenders } from '../lib/tenders';

const NEXT_ACTION: Partial<Record<TakeawayStatus, { to: TakeawayStatus; label: string }[]>> = {
  waiting: [
    { to: 'accepted', label: 'accept' },
    { to: 'refused', label: 'refuse' },
  ],
  accepted: [{ to: 'ready', label: 'markReady' }],
  ready: [{ to: 'done', label: 'markDone' }],
};

const plainButton =
  'rounded-md border border-ink/20 px-4 py-2 text-sm disabled:opacity-50 dark:border-paper/20';
const dangerButton =
  'rounded-md border border-red-700 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50';

const PAY_FILTER_LABELS: Record<PayFilter, string> = {
  '': 'filterPayAll',
  online: 'paidOnlineCard',
  card: 'paidCard',
  cash: 'paidCash',
  other: 'paidOther',
  unpaid: 'filterPayNone',
};

/** The staff's list of takeaway and delivery orders (search, accept or refuse, ready, handed over). */
export function TakeawayBoard({
  initial,
  currency,
  decimals,
  timeZone,
  prepMinutes,
  loyaltyOn = false,
  rewardBp = 0,
  scanned = null,
  pausedUntil = null,
  canPause = false,
}: {
  initial: TakeawayOrder[];
  currency: string;
  decimals: number;
  timeZone: string;
  /** The venue's usual preparation time: what the minutes field starts at. */
  prepMinutes: number;
  /** Stamp cards are on, and their reward as a discount (0: it is handed over). */
  loyaltyOn?: boolean;
  rewardBp?: number;
  /** The order whose QR code was just scanned: only it is shown until the staff ask for all. */
  scanned?: TakeawayOrder | null;
  /** New orders are paused until then. */
  pausedUntil?: string | null;
  /** The venue takes takeaway or delivery orders, so there is something to pause. */
  canPause?: boolean;
}) {
  const t = useT('takeaway');
  const locale = useLocale();
  const [minutes, setMinutes] = useState<Record<number, string>>({});
  const [orders, setOrders] = useState(initial);
  const [filter, setFilter] = useState<OrderFilter>(NO_FILTER);
  /** Every order still kept, fetched when a filter is first used (the regular refresh stays small). */
  const [history, setHistory] = useState<TakeawayOrder[] | null>(scanned ? [scanned] : null);
  const focus = scanned?.id ?? null;
  const filtering = isFiltering(filter);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;

  /** When the list was last fetched, and the status of a failed try: a stale list must never look current. */
  const [updated, setUpdated] = useState<string | null>(null);
  const [stale, setStale] = useState<number | null>(null);
  const [paused, setPaused] = useState(pausedUntil);
  const [pausing, setPausing] = useState(false);
  const refresh = useCallback(async () => {
    const r = await fetch('/api/floor/takeaway', { cache: 'no-store' }).catch(() => null);
    if (r?.ok) {
      const data = (await r.json()) as { orders: TakeawayOrder[]; pausedUntil: string | null };
      setOrders(data.orders);
      setPaused(data.pausedUntil);
      setUpdated(new Date().toISOString());
      setStale(null);
    } else setStale(r?.status ?? 0);
  }, []);
  useVisibleInterval(refresh, 10_000);
  // Back to this window (from the payment page, another app, the browser's back button): look at once.
  useEffect(() => {
    const now = () => void refresh();
    now();
    window.addEventListener('focus', now);
    window.addEventListener('pageshow', now);
    return () => {
      window.removeEventListener('focus', now);
      window.removeEventListener('pageshow', now);
    };
  }, [refresh]);
  // A scanned order may be older than the short list: the long one has every order still kept.
  const wantsAll = filtering || focus !== null;
  useEffect(() => {
    if (!wantsAll) {
      setHistory(null);
      return;
    }
    let gone = false;
    void fetch('/api/floor/takeaway?history=1', { cache: 'no-store' })
      .then(async (r) => {
        if (r.ok && !gone) setHistory(((await r.json()) as { orders: TakeawayOrder[] }).orders);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [wantsAll]);

  async function pause(choice: '30' | '60' | 'tomorrow' | 'off') {
    setPausing(true);
    setError(null);
    try {
      const data = await call<{ pausedUntil: string | null }>(
        '/api/floor/takeaway-pause',
        'PUT',
        { pause: choice },
        t('failed'),
      );
      setPaused(data.pausedUntil);
    } catch (err) {
      setError(errorText(err, t('failed')));
    } finally {
      setPausing(false);
    }
  }

  async function move(id: number, to: TakeawayStatus, minutes?: number) {
    setBusy(id);
    setError(null);
    try {
      const data = await call<{ orders: TakeawayOrder[] }>(
        `/api/floor/takeaway/${id}`,
        'PUT',
        { status: to, minutes },
        t('failed'),
      );
      setOrders(data.orders);
      setHistory((h) => (h ? mergeOrders(h, data.orders) : h));
    } catch (err) {
      setError(errorText(err, t('failed')));
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  /** The order being cancelled or refunded, and why. */
  const [cancelling, setCancelling] = useState<{ id: number; reason: string } | null>(null);
  /** The order single dishes are being taken off: how many of each line, and why. */
  const [part, setPart] = useState<{ id: number; qty: number[]; reason: string } | null>(null);

  async function cancel(id: number, body: object) {
    setBusy(id);
    setError(null);
    try {
      const data = await call<{ orders: TakeawayOrder[]; refunded: boolean }>(
        `/api/floor/takeaway/${id}/cancel`,
        'POST',
        body,
        t('failed'),
      );
      setOrders(data.orders);
      setHistory((h) => (h ? mergeOrders(h, data.orders) : h));
      setCancelling(null);
      setPart(null);
      if (!data.refunded) setError(t('refundFailed'));
    } catch (err) {
      setError(errorText(err, t('failed')));
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  async function bill(id: number, body: HandoverPayment) {
    setBusy(id);
    setError(null);
    try {
      const data = await call<{ orders: TakeawayOrder[] }>(
        `/api/floor/takeaway/${id}/bill`,
        'POST',
        body,
        t('failed'),
      );
      setOrders(data.orders);
      setHistory((h) => (h ? mergeOrders(h, data.orders) : h));
    } catch (err) {
      setError(errorText(err, t('failed')));
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  /** "cash 500 HUF, gift card 1000 HUF": the ways that have an amount. */
  const ways = (v: Tenders) =>
    (['cash', 'card', 'other', 'gift'] as const)
      .filter((k) => v[k] > 0)
      .map((k) => t(`way${k[0]!.toUpperCase()}${k.slice(1)}`, { amount: money(v[k]) }))
      .join(', ');
  const severalWays = (o: TakeawayOrder) =>
    !o.paid &&
    !!o.tenders &&
    (o.tenders.gift > 0 ||
      [o.tenders.cash, o.tenders.card, o.tenders.other].filter((v) => v > 0).length > 1);

  /** What the staff read before refunding `amount` of an order: where each part of the money goes. */
  const refundText = (o: TakeawayOrder, amount: number) => {
    if (o.paid) return t('cancelMoneyCard', { amount: money(amount) });
    if (!o.tenders) return t('cancelMoneyHand', { amount: money(amount) });
    const { back } = refundTenders(o.tenders, 0, amount, o.giftGone);
    const inMoney = back.cash + back.card + back.other;
    return [
      back.gift > 0 ? t('backGift', { amount: money(back.gift) }) : null,
      inMoney > 0 ? t('cancelMoneyHand', { amount: money(inMoney) }) : null,
      [back.cash, back.card, back.other].filter((v) => v > 0).length > 1
        ? t('backWays', { parts: ways(back) })
        : null,
    ]
      .filter(Boolean)
      .join(' ');
  };
  /** What the order comes to on its bill now (a reward may be off it). */
  const onBill = (o: TakeawayOrder, qty?: number[]) =>
    o.billId ? discountedTotal(o.lines, o.discountBp, qty) : null;

  /** Under the dish picker: what comes back for them, or the new total when nothing was paid yet. */
  const partText = (o: TakeawayOrder, qty: number[]) => {
    const staying = o.lines.map((l, i) => l.qty - (qty[i] ?? 0));
    const sum = (n: number[]) => o.lines.reduce((a, l, i) => a + l.priceMinor * (n[i] ?? 0), 0);
    if (o.billId)
      return refundText(o, onBill(o)! - discountedTotal(o.lines, o.discountBp, staying));
    if (o.paid)
      return t('cancelMoneyCard', { amount: money(sum(o.lines.map((_, i) => qty[i] ?? 0))) });
    return t('partNewTotal', { amount: money(sum(staying)) });
  };

  const shown =
    focus !== null
      ? mergeOrders(history ?? [], orders).filter((o) => o.id === focus)
      : filtering
        ? filterOrders(mergeOrders(history ?? [], orders), filter)
        : orders;
  return (
    <div className="space-y-3">
      {focus !== null && scanned ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-quake p-3">
          <p className="font-semibold">{t('scanBanner', { number: scanned.number })}</p>
          <button
            type="button"
            className={plainButton}
            // A fresh load of the screen: all the orders, and the owner's settings.
            onClick={() => window.location.assign(window.location.pathname)}
          >
            {t('scanShowAll')}
          </button>
        </div>
      ) : null}
      {canPause && focus === null ? (
        <div
          className={`flex flex-wrap items-center gap-2 rounded-lg border p-3 ${paused ? 'border-red-700' : 'border-ink/20 dark:border-paper/20'}`}
        >
          <p role="status" className={`text-sm font-medium ${paused ? 'text-red-700' : ''}`}>
            {paused
              ? t('pausedStaff', { time: formatDateTime(paused, timeZone, 'datetime', locale) })
              : t('pauseLabel')}
          </p>
          {paused ? (
            <button
              type="button"
              className={plainButton}
              disabled={pausing}
              onClick={() => void pause('off')}
            >
              {t('pauseOff')}
            </button>
          ) : (
            (['30', '60', 'tomorrow'] as const).map((choice) => (
              <button
                key={choice}
                type="button"
                className={plainButton}
                disabled={pausing}
                onClick={() => void pause(choice)}
              >
                {choice === 'tomorrow'
                  ? t('pauseTomorrow')
                  : t('pauseMinutes', { minutes: choice })}
              </button>
            ))
          )}
        </div>
      ) : null}
      <div className={`flex flex-wrap items-end gap-3 ${focus !== null ? 'hidden' : ''}`}>
        <input
          type="search"
          value={filter.q}
          onChange={(e) => setFilter({ ...filter, q: e.target.value })}
          placeholder={t('search')}
          aria-label={t('search')}
          className={`${fieldClass} mt-0 max-w-sm`}
        />
        <label className="block text-sm">
          {t('filterPay')}
          <select
            value={filter.pay}
            onChange={(e) => setFilter({ ...filter, pay: e.target.value as PayFilter })}
            className={fieldClass}
          >
            {PAY_FILTERS.map((v) => (
              <option key={v} value={v}>
                {t(PAY_FILTER_LABELS[v])}
              </option>
            ))}
          </select>
        </label>
        {(['from', 'to'] as const).map((key) => (
          <label key={key} className="block text-sm">
            {t(key === 'from' ? 'filterFrom' : 'filterTo')}
            <input
              type="datetime-local"
              value={filter[key]}
              onChange={(e) => setFilter({ ...filter, [key]: e.target.value })}
              className={fieldClass}
            />
          </label>
        ))}
        {filtering ? (
          <button
            type="button"
            onClick={() => setFilter(NO_FILTER)}
            className="rounded-md border border-ink/20 px-4 py-2 text-sm dark:border-paper/20"
          >
            {t('filterClear')}
          </button>
        ) : null}
      </div>
      {filtering ? (
        <p className="text-sm opacity-70">{t('filterFound', { count: shown.length })}</p>
      ) : null}
      {stale !== null ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {t('notUpdating', { code: stale })}
        </p>
      ) : updated ? (
        <p className="text-xs opacity-60">
          {t('updatedAt', { time: formatDateTime(updated, timeZone, 'time', locale) })}
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {shown.length === 0 ? (
        <p className="opacity-70">{t(filtering ? 'noneFound' : 'none')}</p>
      ) : null}
      <ul className="space-y-3">
        {shown.map((o) => (
          <li
            key={o.id}
            className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">
                {o.kind === 'delivery' ? '🛵' : '🛍️'} {o.name}{' '}
                <span className="font-normal opacity-70">
                  · {t(o.kind === 'delivery' ? 'kindDelivery' : 'kindPickup')}
                </span>{' '}
                <span className="tabular-nums">#{o.number}</span>
              </p>
              <span className="ml-auto flex flex-col items-end gap-2">
                <span className="rounded-full border border-ink/20 px-2 py-0.5 text-xs dark:border-paper/20">
                  {t(`st${o.status[0]!.toUpperCase()}${o.status.slice(1)}`)}
                </span>
                {o.moneyBack && o.moneyBack !== 'due' ? (
                  <span className="rounded-full border border-red-700 px-3 py-1 text-xs font-medium text-red-700">
                    ↩️ {t('refundedLabel')}
                  </span>
                ) : severalWays(o) ? (
                  <PaidLabel text={t('paidParts', { parts: ways(o.tenders!) })} />
                ) : paidBy(o) ? (
                  <PaidLabel
                    text={
                      t(
                        paidBy(o) === 'online'
                          ? 'paidOnlineCard'
                          : paidBy(o) === 'cash'
                            ? 'paidCash'
                            : paidBy(o) === 'card'
                              ? 'paidCard'
                              : 'paidOther',
                      ) + (paidBy(o) === 'other' && o.payNote ? `: ${o.payNote}` : '')
                    }
                  />
                ) : null}
              </span>
            </div>
            <p className="text-sm">
              <a href={`tel:${o.phone.replace(/[^0-9+]/g, '')}`} className="underline">
                📞 {o.phone}
              </a>
              {o.address ? <span> · 📍 {o.address}</span> : null}
            </p>
            <ul className="text-sm">
              {o.lines.map((l, i) => (
                <li key={i}>
                  {l.qty} × {l.name}
                  {l.note ? <span className="opacity-70"> ({l.note})</span> : null}
                </li>
              ))}
            </ul>
            {o.note ? <p className="text-sm italic">“{o.note}”</p> : null}
            {o.removed?.length ? (
              <ul className="text-sm text-red-700">
                {o.removed.map((l, i) => (
                  <li key={i}>
                    ↩️ {t('takenOff')}: {l.qty} × {l.name} — “{l.reason}”
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-sm opacity-80">
              {t('total', { amount: money(o.totalMinor) })} ·{' '}
              {paidBy(o) || o.cancelReason || o.moneyBack ? '' : `${t('payOnHandover')} · `}
              {formatDateTime(o.createdAt, timeZone, 'datetime', locale)}
            </p>
            {o.etaAt && (o.status === 'accepted' || o.status === 'ready') ? (
              <p className="text-sm font-medium">
                {t('etaStaff', { time: formatDateTime(o.etaAt, timeZone, 'time', locale) })}
              </p>
            ) : null}
            {o.wanted && !o.etaAt && o.status !== 'refused' && o.status !== 'cancelled' ? (
              <p className="text-sm font-semibold">⏰ {t('wantedStaff', { time: o.wanted })}</p>
            ) : null}
            {o.status === 'waiting' ? (
              <label className="block text-sm">
                {t('etaLabel')}
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={minutes[o.id] ?? String(prepMinutes)}
                  onChange={(e) => setMinutes({ ...minutes, [o.id]: e.target.value })}
                  className={`${fieldClass} max-w-24`}
                />
              </label>
            ) : null}
            {/* Paid on handover: the payment puts the order on a bill (billId is undefined before migration 0053). */}
            {!o.paid && o.billId === null && (o.status === 'ready' || o.status === 'done') ? (
              <TakeawayPay
                order={o}
                busy={busy === o.id}
                decimals={decimals}
                money={money}
                loyaltyOn={loyaltyOn}
                rewardBp={rewardBp}
                onPay={(body) => void bill(o.id, body)}
              />
            ) : null}
            {o.cancelReason ? (
              <p className="text-sm font-medium text-red-700">
                {t(o.status === 'done' ? 'refundedWhy' : 'cancelledWhy', {
                  reason: o.cancelReason,
                })}
              </p>
            ) : null}
            {o.moneyBack === 'due' ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-red-700">
                  {t('refundPending')}{' '}
                  <Link href="/online-payments" className="underline">
                    {t('refundWhere')}
                  </Link>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === o.id}
                    onClick={() => void cancel(o.id, { retry: true })}
                    className={primaryButton}
                  >
                    {t('refundRetry')}
                  </button>
                  <button
                    type="button"
                    disabled={busy === o.id}
                    onClick={() => void cancel(o.id, { byHand: true })}
                    className={plainButton}
                  >
                    {t('refundByHand')}
                  </button>
                </div>
              </div>
            ) : o.paid && o.status === 'refused' ? (
              <p className="text-sm font-medium text-red-700">
                {t('refundDue')}{' '}
                <Link href="/online-payments" className="underline">
                  {t('refundWhere')}
                </Link>
              </p>
            ) : null}
            {!o.cancelReason && ['accepted', 'ready', 'done'].includes(o.status) ? (
              cancelling?.id === o.id ? (
                <form
                  className="space-y-2 rounded-md border border-red-700/40 p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void cancel(o.id, { reason: cancelling.reason });
                  }}
                >
                  <label className="block text-sm">
                    {t('cancelReasonLabel')}
                    <input
                      autoFocus
                      required
                      minLength={2}
                      maxLength={CANCEL_REASON_MAX}
                      value={cancelling.reason}
                      onChange={(e) => setCancelling({ id: o.id, reason: e.target.value })}
                      className={`${fieldClass} max-w-sm`}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['cancelReasonMissing', 'cancelReasonWrong'] as const).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCancelling({ id: o.id, reason: t(key) })}
                        className="rounded-full border border-ink/20 px-3 py-1 text-xs dark:border-paper/20"
                      >
                        {t(key)}
                      </button>
                    ))}
                  </div>
                  <p className="text-sm">
                    {o.paid || o.billId
                      ? refundText(o, onBill(o) ?? o.totalMinor)
                      : t('cancelMoneyNone')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={busy === o.id} className={dangerButton}>
                      {t(
                        o.status === 'done' && (o.paid || o.billId) ? 'refundOrder' : 'cancelOrder',
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelling(null)}
                      className={plainButton}
                    >
                      {t('cancelKeep')}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCancelling({ id: o.id, reason: '' })}
                  className={dangerButton}
                >
                  {t(o.status === 'done' && (o.paid || o.billId) ? 'refundOrder' : 'cancelOrder')}
                </button>
              )
            ) : null}
            {!o.cancelReason &&
            ['accepted', 'ready', 'done'].includes(o.status) &&
            o.lines.reduce((a, l) => a + l.qty, 0) > 1 ? (
              part?.id === o.id ? (
                <form
                  className="space-y-2 rounded-md border border-red-700/40 p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void cancel(o.id, {
                      reason: part.reason,
                      lines: o.lines.flatMap((l, line) =>
                        part.qty[line] ? [{ line, name: l.name, qty: part.qty[line] }] : [],
                      ),
                    });
                  }}
                >
                  <p className="text-sm font-medium">{t('partWhich')}</p>
                  {o.lines.map((l, line) => (
                    <label key={line} className="flex items-center gap-2 text-sm">
                      <select
                        value={part.qty[line] ?? 0}
                        onChange={(e) => {
                          const qty = [...part.qty];
                          qty[line] = Number(e.target.value);
                          setPart({ ...part, qty });
                        }}
                        className="w-20 shrink-0 rounded-md border border-ink/20 bg-white px-2 py-1 dark:border-paper/20 dark:bg-zinc-900"
                      >
                        {Array.from({ length: l.qty + 1 }, (_, n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <span>
                        × {l.name}
                        {l.note ? <span className="opacity-70"> ({l.note})</span> : null}
                      </span>
                    </label>
                  ))}
                  <label className="block text-sm">
                    {t('cancelReasonLabel')}
                    <input
                      required
                      minLength={2}
                      maxLength={CANCEL_REASON_MAX}
                      value={part.reason}
                      onChange={(e) => setPart({ ...part, reason: e.target.value })}
                      className={`${fieldClass} max-w-sm`}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['cancelReasonMissing', 'cancelReasonWrong'] as const).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPart({ ...part, reason: t(key) })}
                        className="rounded-full border border-ink/20 px-3 py-1 text-xs dark:border-paper/20"
                      >
                        {t(key)}
                      </button>
                    ))}
                  </div>
                  {part.qty.some(Boolean) ? (
                    <p className="text-sm">{partText(o, part.qty)}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={busy === o.id || !part.qty.some(Boolean)}
                      className={dangerButton}
                    >
                      {t(o.paid || o.billId ? 'refundDishes' : 'removeDishes')}
                    </button>
                    <button type="button" onClick={() => setPart(null)} className={plainButton}>
                      {t('cancelKeep')}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCancelling(null);
                    setPart({ id: o.id, qty: [], reason: '' });
                  }}
                  className={`${plainButton} mr-2`}
                >
                  {t(o.paid || o.billId ? 'refundDishes' : 'removeDishes')}
                </button>
              )
            ) : null}
            {o.billId ? (
              <p className="text-sm">
                <Link href={`/receipt/${o.billId}`} className="underline">
                  {t('noteLink')}
                </Link>
              </p>
            ) : null}
            {NEXT_ACTION[o.status] ? (
              <div className="flex flex-wrap gap-2">
                {NEXT_ACTION[o.status]!.map((a) => (
                  <button
                    key={a.to}
                    type="button"
                    disabled={busy === o.id}
                    onClick={() =>
                      void move(
                        o.id,
                        a.to,
                        a.to === 'accepted' ? Number(minutes[o.id] ?? prepMinutes) : undefined,
                      )
                    }
                    className={
                      a.to === 'refused'
                        ? 'rounded-md border border-red-700 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50'
                        : a.to === 'done' && o.billId === null && !o.paid
                          ? 'rounded-md border border-ink/20 px-4 py-2 text-sm disabled:opacity-50 dark:border-paper/20'
                          : primaryButton
                    }
                  >
                    {t(a.to === 'done' && o.billId === null && !o.paid ? 'doneNoBill' : a.label)}
                  </button>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The owner's takeaway settings (a form with its own Save button). */
export function TakeawaySettingsForm({
  initial,
  decimals,
  onlinePay,
  cardReady,
  cardMin,
  cardMinMinor,
  initialLater,
}: {
  initial: TakeawaySettings;
  /** Guests may ask for a time later today. */
  initialLater: boolean;
  decimals: number;
  onlinePay: OnlinePay;
  /** Whether card payments are set up and switched on (else the choice has no effect yet). */
  cardReady: boolean;
  /** The smallest order that can be paid by card, with its currency. */
  cardMin: string;
  cardMinMinor: number;
}) {
  const t = useT('takeaway');
  const [s, setS] = useState({
    pickupOn: initial.pickupOn,
    deliveryOn: initial.deliveryOn,
    min: initial.minMinor ? formatMinor(initial.minMinor, decimals) : '',
    prepMinutes: String(initial.prepMinutes),
    deliveryNote: initial.deliveryNote,
    onlinePay,
    laterOn: initialLater,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  /** With card payment the minimum cannot be lower than the smallest card charge: the field shows it at once. */
  const atLeastCard = (min: string, pay: OnlinePay) => {
    const typed = min.trim() === '' ? 0 : parsePrice(min, decimals);
    return pay !== 'off' && typed !== null && typed < cardMinMinor
      ? formatMinor(cardMinMinor, decimals)
      : min;
  };
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const saved = await call<TakeawaySettings>(
        '/api/venue/takeaway',
        'PUT',
        { ...s, prepMinutes: Number(s.prepMinutes) },
        t('failed'),
      );
      setS((now) => ({ ...now, min: saved.minMinor ? formatMinor(saved.minMinor, decimals) : '' }));
      setMessage({ text: t('saved'), ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => void save(e)}
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
    >
      <h2 className="font-display text-xl font-bold">{t('settingsTitle')}</h2>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={s.pickupOn}
          onChange={(e) => setS({ ...s, pickupOn: e.target.checked })}
        />
        {t('pickupOn')}
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={s.deliveryOn}
          onChange={(e) => setS({ ...s, deliveryOn: e.target.checked })}
        />
        {t('deliveryOn')}
      </label>
      <label className="block">
        <span className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={s.laterOn}
            onChange={(e) => setS({ ...s, laterOn: e.target.checked })}
          />
          {t('laterOn')}
        </span>
        <span className="text-xs opacity-70">{t('laterHint')}</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t('minOrder')}
          <input
            value={s.min}
            inputMode="decimal"
            onChange={(e) => setS({ ...s, min: e.target.value })}
            onBlur={() => setS((now) => ({ ...now, min: atLeastCard(now.min, now.onlinePay) }))}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm">
          {t('prepMinutes')}
          <input
            value={s.prepMinutes}
            inputMode="numeric"
            onChange={(e) => setS({ ...s, prepMinutes: e.target.value })}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="block text-sm">
        {t('deliveryNote')}
        <input
          value={s.deliveryNote}
          maxLength={300}
          onChange={(e) => setS({ ...s, deliveryNote: e.target.value })}
          className={fieldClass}
        />
        <span className="text-xs opacity-70">{t('deliveryNoteHint')}</span>
      </label>
      <label className="block text-sm">
        {t('onlinePayLabel')}
        <select
          value={s.onlinePay}
          onChange={(e) => {
            const pay = e.target.value as OnlinePay;
            setS({ ...s, onlinePay: pay, min: atLeastCard(s.min, pay) });
          }}
          className={fieldClass}
        >
          <option value="off">{t('onlinePayOff')}</option>
          <option value="may">{t('onlinePayMay')}</option>
          <option value="required">{t('onlinePayRequired')}</option>
        </select>
        <span className="text-xs opacity-70">
          {cardReady ? t('onlinePayHint') : t('onlinePayNoCards')}{' '}
          {t('onlinePayMin', { amount: cardMin })}
        </span>
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {t('save')}
        </button>
        {message ? (
          <span className={message.ok ? 'text-sm' : 'text-sm text-red-700'}>{message.text}</span>
        ) : null}
      </div>
    </form>
  );
}
