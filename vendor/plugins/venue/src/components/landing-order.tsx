'use client';

import { useCallback, useState } from 'react';
import { useT } from '@devquake/ui';
import {
  cartCount,
  cartLines,
  cartTotal,
  changeQty,
  setNote,
  NOTE_MAX,
  type CatalogItem,
} from '../lib/landing-cart';
import { formatMinor } from '../lib/model';
import { errorText } from './client';
import { useVisibleInterval } from './floor-view';
import { useCart } from './use-cart';

interface OrderView {
  status: 'waiting' | 'confirmed' | 'refused';
  at: string;
  by: string | null;
  lines: { name: string; qty: number }[];
}

/**
 * The guest's order across all the venue page's categories: a bar at the bottom of every page ("Your order · 3 · 12.40")
 * that opens the list of what was chosen (change amounts, a wish per item) and sends it as ONE order to the table's
 * waiter, who confirms it (the same flow and API as the table sticker's order). After sending, the bar shows the state.
 */
export function LandingOrder({
  code,
  catalog,
  currency,
  decimals,
  initial,
  accent,
}: {
  code: string;
  catalog: CatalogItem[];
  currency: string;
  decimals: number;
  initial: OrderView | null;
  /** The bar's colours. */
  accent: { background: string; color: string };
}) {
  const t = useT('landing');
  const to = useT('order');
  const [cart, save] = useCart(code);
  const [order, setOrder] = useState(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lines = cartLines(cart, catalog);
  const total = cartTotal(lines);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;

  const refresh = useCallback(async () => {
    if (order?.status !== 'waiting') return;
    const r = await fetch(`/api/guest-order/${code}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok) setOrder(((await r.json()) as { order: OrderView | null }).order);
  }, [code, order?.status]);
  useVisibleInterval(refresh, 10_000);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/guest-order/${code}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: lines.map((l) => ({ itemId: l.id, qty: l.qty, note: l.note })),
        }),
      });
      const data = (await r.json().catch(() => ({}))) as { order?: OrderView; error?: string };
      if (!r.ok || !data.order) throw new Error(data.error ?? to('failed'));
      setOrder(data.order);
      save({});
      setOpen(false);
    } catch (err) {
      setError(errorText(err, to('failed')));
    } finally {
      setBusy(false);
    }
  }

  const status =
    order?.status === 'waiting'
      ? to('statusWaiting')
      : order?.status === 'confirmed'
        ? to('statusConfirmed', { name: order.by ?? '' })
        : order?.status === 'refused'
          ? to('statusRefused')
          : null;

  if (lines.length === 0 && !status) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 print:hidden" aria-live="polite">
      {open && lines.length > 0 ? (
        <div className="mx-auto max-h-[70vh] max-w-xl space-y-3 overflow-y-auto rounded-t-2xl border bg-white p-4 text-black shadow-2xl">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{to('basket')}</h2>
            <button type="button" className="text-sm underline" onClick={() => setOpen(false)}>
              {t('closePanel')}
            </button>
          </div>
          <p className="text-sm text-black/70">{to('guestIntro')}</p>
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
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void send()}
            className="w-full rounded-md px-4 py-3 font-semibold disabled:opacity-50"
            style={accent}
          >
            {busy ? to('sending') : to('send')}
          </button>
          <p className="text-xs text-black/60">{to('sendHint')}</p>
        </div>
      ) : null}
      <div className="px-4 py-3 shadow-2xl" style={accent}>
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          {lines.length > 0 ? (
            <>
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
            </>
          ) : (
            <span className="font-medium">{status}</span>
          )}
        </div>
      </div>
    </div>
  );
}
