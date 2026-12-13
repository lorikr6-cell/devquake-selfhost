'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { localizePath, useLocale, useT } from '@devquake/ui';
import {
  cartCount,
  cartLines,
  cartTotal,
  changeQty,
  setNote,
  takeawayCartKey,
  NOTE_MAX,
  type CatalogItem,
} from '../lib/landing-cart';
import { formatMinor } from '../lib/model';
import type { OnlinePay, TakeawayKind } from '../lib/takeaway';
import { call, errorText } from './client';
import { useCart } from './use-cart';

/** The form is white in both themes, so its fields are light too: `fieldClass` turns dark and hid what was typed. */
const lightField =
  'mt-1 block w-full rounded-md border border-black/20 bg-white px-3 py-2 text-black [color-scheme:light]';

/**
 * Takeaway and delivery on the venue page for a guest without a table: the same bar at the bottom ("Your order · 3 ·
 * 12.40") opens the list and the guest's contact form, and the order goes to the venue as ONE order; the guest then
 * follows it on their own page (`/o/<code>`) and pays when it is handed over, or by card when ordering.
 */
export function LandingTakeaway({
  slug,
  catalog,
  currency,
  decimals,
  pickup,
  delivery,
  minMinor,
  prepMinutes,
  deliveryNote,
  accent,
  pay,
  askEmail = false,
  times = [],
}: {
  slug: string;
  catalog: CatalogItem[];
  currency: string;
  decimals: number;
  pickup: boolean;
  delivery: boolean;
  minMinor: number;
  prepMinutes: number;
  deliveryNote: string;
  accent: { background: string; color: string };
  /** Paying by card when ordering, when it works at this venue now. */
  pay: OnlinePay;
  /** The order number and link can be emailed (the host can send to guests). */
  askEmail?: boolean;
  /** Times later today the order may be asked for, "HH:MM" (empty: only as soon as possible). */
  times?: string[];
}) {
  const t = useT('landing');
  const to = useT('order');
  const tt = useT('takeaway');
  const locale = useLocale();
  const router = useRouter();
  const [cart, save] = useCart(takeawayCartKey(slug));
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<TakeawayKind>(pickup ? 'pickup' : 'delivery');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    note: '',
    website: '',
    at: '',
  });
  const lines = cartLines(cart, catalog);
  const total = cartTotal(lines);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  if (lines.length === 0) return null;
  const belowMin = total < minMinor;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await call<{ code: string; payUrl?: string; mail?: 'sent' | 'failed' }>(
        `/api/takeaway/${slug}`,
        'POST',
        {
          kind,
          name: form.name,
          phone: form.phone,
          address: kind === 'delivery' ? form.address : '',
          note: form.note,
          website: form.website,
          email: askEmail ? form.email : undefined,
          at: times.length > 0 ? form.at : undefined,
          items: lines.map((l) => ({ itemId: l.id, qty: l.qty, note: l.note })),
        },
        tt('failed'),
      );
      save({});
      if (data.code === 'bot') {
        setOpen(false);
        return;
      }
      // The venue asks for the payment first: straight to Stripe's page.
      if (data.payUrl) window.location.assign(data.payUrl);
      else
        router.push(
          localizePath(`/o/${data.code}${data.mail ? `?mail=${data.mail}` : ''}`, locale),
        );
    } catch (err) {
      setError(errorText(err, tt('failed')));
      setBusy(false);
    }
  }

  const field = (
    key: 'name' | 'phone' | 'email' | 'address' | 'note',
    label: string,
    props = {},
  ) => (
    <label className="block text-sm">
      {label}
      <input
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={lightField}
        {...props}
      />
    </label>
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 print:hidden" aria-live="polite">
      {open ? (
        <form
          onSubmit={(e) => void send(e)}
          className="mx-auto max-h-[75vh] max-w-xl space-y-3 overflow-y-auto rounded-t-2xl border bg-white p-4 text-black shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{tt('orderTitle')}</h2>
            <button type="button" className="text-sm underline" onClick={() => setOpen(false)}>
              {t('closePanel')}
            </button>
          </div>
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.id} className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{l.name}</span>
                    <span className="block text-xs text-black/60">
                      {money(l.priceMinor * l.qty)}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={to('less', { name: l.name })}
                    onClick={() => save(changeQty(cart, l.id, -1))}
                    className="size-8 rounded-full border border-black/30"
                  >
                    −
                  </button>
                  <span className="w-5 text-center tabular-nums">{l.qty}</span>
                  <button
                    type="button"
                    aria-label={to('more', { name: l.name })}
                    onClick={() => save(changeQty(cart, l.id, 1))}
                    className="size-8 rounded-full border border-black/30"
                  >
                    +
                  </button>
                </div>
                <input
                  value={l.note}
                  maxLength={NOTE_MAX}
                  onChange={(e) => save(setNote(cart, l.id, e.target.value))}
                  placeholder={to('notePlaceholder')}
                  aria-label={to('note', { name: l.name })}
                  className="w-full rounded-md border border-black/20 bg-white px-2 py-1 text-sm text-black [color-scheme:light]"
                />
              </li>
            ))}
          </ul>
          <p className="font-semibold">{to('total', { amount: money(total) })}</p>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{tt('chooseKind')}</legend>
            <div className="flex gap-4 text-sm">
              {pickup ? (
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="kind"
                    checked={kind === 'pickup'}
                    onChange={() => setKind('pickup')}
                  />
                  {tt('kindPickup')}
                </label>
              ) : null}
              {delivery ? (
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="kind"
                    checked={kind === 'delivery'}
                    onChange={() => setKind('delivery')}
                  />
                  {tt('kindDelivery')}
                </label>
              ) : null}
            </div>
            {kind === 'delivery' && deliveryNote ? (
              <p className="text-xs text-black/70">{deliveryNote}</p>
            ) : null}
          </fieldset>
          {times.length > 0 ? (
            <label className="block text-sm">
              {tt('whenLabel')}
              <select
                value={form.at}
                onChange={(e) => setForm({ ...form, at: e.target.value })}
                className={lightField}
              >
                <option value="">{tt('whenNow')}</option>
                {times.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {field('name', tt('yourName'), { required: true, maxLength: 60, autoComplete: 'name' })}
          {field('phone', tt('yourPhone'), {
            required: true,
            maxLength: 30,
            inputMode: 'tel',
            autoComplete: 'tel',
          })}
          {askEmail ? (
            <div>
              {field('email', tt('yourEmail'), {
                type: 'email',
                maxLength: 254,
                autoComplete: 'email',
              })}
              <p className="mt-1 text-xs text-black/70">{tt('emailHint')}</p>
            </div>
          ) : null}
          {kind === 'delivery'
            ? field('address', tt('yourAddress'), {
                required: true,
                maxLength: 200,
                autoComplete: 'street-address',
              })
            : null}
          {field('note', tt('yourNote'), { maxLength: 200 })}
          {/* A hidden field only a bot fills in. */}
          <input
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="absolute -left-[9999px] size-0 opacity-0"
          />
          <p className="text-xs text-black/70">
            {tt('prepLine', { minutes: prepMinutes })}
            {minMinor > 0 ? ` ${tt('minLine', { amount: money(minMinor) })}` : ''}
          </p>
          <p className="text-xs text-black/70">
            {tt(pay === 'required' ? 'payLineRequired' : pay === 'may' ? 'payLineMay' : 'payLine')}
          </p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button
            type="submit"
            disabled={busy || belowMin}
            className="w-full rounded-md px-4 py-3 font-semibold disabled:opacity-50"
            style={accent}
          >
            {busy ? tt('sending') : tt(pay === 'required' ? 'sendAndPay' : 'send')}
          </button>
        </form>
      ) : null}
      <div className="px-4 py-3 shadow-2xl" style={accent}>
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <span className="font-medium">
            {t('cartBar', { count: cartCount(lines), amount: money(total) })}
          </span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="rounded-full border border-current px-4 py-1.5 font-semibold"
          >
            {t('cartOpen')}
          </button>
        </div>
      </div>
    </div>
  );
}
