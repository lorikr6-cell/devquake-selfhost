'use client';

import { useCallback, useState } from 'react';
import { formatDateTime, Link, useLocale, useT } from '@devquake/ui';
import { formatMinor, parsePrice } from '../lib/model';
import {
  PAY_NOTE_MAX,
  paidBy,
  type OnlinePay,
  type TakeawaySettings,
  type TakeawayStatus,
} from '../lib/takeaway';
import type { TakeawayOrder } from '../lib/takeaway-data';
import { call, errorText, fieldClass, primaryButton } from './client';
import { useVisibleInterval } from './floor-view';
import { PaidLabel } from './paid-label';

const NEXT_ACTION: Partial<Record<TakeawayStatus, { to: TakeawayStatus; label: string }[]>> = {
  waiting: [
    { to: 'accepted', label: 'accept' },
    { to: 'refused', label: 'refuse' },
  ],
  accepted: [{ to: 'ready', label: 'markReady' }],
  ready: [{ to: 'done', label: 'markDone' }],
};

/** The staff's list of takeaway and delivery orders (search, accept or refuse, ready, handed over). */
export function TakeawayBoard({
  initial,
  currency,
  decimals,
  timeZone,
  prepMinutes,
}: {
  initial: TakeawayOrder[];
  currency: string;
  decimals: number;
  timeZone: string;
  /** The venue's usual preparation time: what the minutes field starts at. */
  prepMinutes: number;
}) {
  const t = useT('takeaway');
  const locale = useLocale();
  const [minutes, setMinutes] = useState<Record<number, string>>({});
  const [orders, setOrders] = useState(initial);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;

  const refresh = useCallback(async () => {
    const r = await fetch('/api/floor/takeaway', { cache: 'no-store' }).catch(() => null);
    if (r?.ok) setOrders(((await r.json()) as { orders: TakeawayOrder[] }).orders);
  }, []);
  useVisibleInterval(refresh, 10_000);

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
    } catch (err) {
      setError(errorText(err, t('failed')));
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  /** The order whose "paid another way" note is being written, and the note. */
  const [other, setOther] = useState<{ id: number; note: string } | null>(null);

  async function bill(id: number, payment: 'cash' | 'card' | 'other', note?: string) {
    setBusy(id);
    setError(null);
    try {
      const data = await call<{ orders: TakeawayOrder[] }>(
        `/api/floor/takeaway/${id}/bill`,
        'POST',
        { payment, note },
        t('failed'),
      );
      setOrders(data.orders);
      setOther(null);
    } catch (err) {
      setError(errorText(err, t('failed')));
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  const query = q.trim().toLowerCase();
  const shown = orders.filter(
    (o) =>
      !query ||
      o.name.toLowerCase().includes(query) ||
      o.phone.toLowerCase().includes(query) ||
      o.lines.some((l) => l.name.toLowerCase().includes(query)),
  );
  return (
    <div className="space-y-3">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('search')}
        aria-label={t('search')}
        className={`${fieldClass} mt-0 max-w-sm`}
      />
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {shown.length === 0 ? <p className="opacity-70">{t('none')}</p> : null}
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
                </span>
              </p>
              <span className="ml-auto flex flex-col items-end gap-2">
                <span className="rounded-full border border-ink/20 px-2 py-0.5 text-xs dark:border-paper/20">
                  {t(`st${o.status[0]!.toUpperCase()}${o.status.slice(1)}`)}
                </span>
                {paidBy(o) ? (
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
            <p className="text-sm opacity-80">
              {t('total', { amount: money(o.totalMinor) })} ·{' '}
              {paidBy(o) ? '' : `${t('payOnHandover')} · `}
              {formatDateTime(o.createdAt, timeZone, 'datetime', locale)}
            </p>
            {o.etaAt && (o.status === 'accepted' || o.status === 'ready') ? (
              <p className="text-sm font-medium">
                {t('etaStaff', { time: formatDateTime(o.etaAt, timeZone, 'time', locale) })}
              </p>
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
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {t(o.status === 'ready' ? 'payAsk' : 'notOnBill')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['cash', 'card', 'other'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busy === o.id}
                      onClick={() =>
                        m === 'other' ? setOther({ id: o.id, note: '' }) : void bill(o.id, m)
                      }
                      className={primaryButton}
                    >
                      {t(m === 'cash' ? 'paidCash' : m === 'card' ? 'paidCard' : 'paidOther')}
                    </button>
                  ))}
                </div>
                {other?.id === o.id ? (
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void bill(o.id, 'other', other.note);
                    }}
                  >
                    <label className="block text-sm">
                      {t('payNoteLabel')}
                      <input
                        autoFocus
                        required
                        minLength={2}
                        maxLength={PAY_NOTE_MAX}
                        value={other.note}
                        onChange={(e) => setOther({ id: o.id, note: e.target.value })}
                        className={`${fieldClass} max-w-sm`}
                      />
                      <span className="text-xs opacity-70">{t('payNoteHint')}</span>
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" disabled={busy === o.id} className={primaryButton}>
                        {t('paidOther')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOther(null)}
                        className="rounded-md border border-ink/20 px-4 py-2 text-sm dark:border-paper/20"
                      >
                        {t('payNoteCancel')}
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>
            ) : null}
            {o.paid && o.status === 'refused' ? (
              <p className="text-sm font-medium text-red-700">
                {t('refundDue')}{' '}
                <Link href="/online-payments" className="underline">
                  {t('refundWhere')}
                </Link>
              </p>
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
}: {
  initial: TakeawaySettings;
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
