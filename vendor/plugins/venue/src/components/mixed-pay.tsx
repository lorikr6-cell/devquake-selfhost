'use client';

import { useT } from '@devquake/ui';
import { useState } from 'react';
import { PAYMENTS, type Payment } from '../lib/bill';
import { MAX_SHARES, equalShares, partsOfShares } from '../lib/pay-parts';
import { formatMinor, parsePrice } from '../lib/model';
import { fieldClass, primaryButton } from './client';

/** Paying with more than one method: an amount per method that must add up to what is due. */
export function MixedPay({
  due,
  values,
  onChange,
  busy,
  decimals,
  money,
  onPay,
  onClose,
}: {
  due: number;
  values: Record<'cash' | 'card' | 'other', string>;
  onChange: (v: Record<'cash' | 'card' | 'other', string>) => void;
  busy: boolean;
  decimals: number;
  money: (m: number) => string;
  onPay: (parts: Record<'cash' | 'card' | 'other', number>) => void;
  onClose: () => void;
}) {
  const t = useT('table');
  const tr = useT('receipt');
  const methods = ['cash', 'card', 'other'] as const;
  const parts = { cash: 0, card: 0, other: 0 };
  let valid = true;
  for (const m of methods) {
    const raw = values[m].trim();
    if (!raw) continue;
    const minor = parsePrice(raw, decimals);
    if (minor === null) valid = false;
    else parts[m] = minor;
  }
  const [guests, setGuests] = useState('');
  const [how, setHow] = useState<Payment[]>([]);
  const n = Number(guests);
  const shares = guests.trim() ? equalShares(due, n) : null;
  const entered = parts.cash + parts.card + parts.other;
  const diff = due - entered;
  return (
    <div className="space-y-2 rounded-md border border-ink/10 p-3 text-sm dark:border-paper/10">
      <p>{tr('mixedHint', { amount: money(due) })}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {methods.map((m) => (
          <label key={m} className="block">
            {t(`pay.${m}`)}
            <input
              className={fieldClass}
              inputMode="decimal"
              value={values[m]}
              onChange={(e) => onChange({ ...values, [m]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="space-y-2 border-t border-ink/10 pt-2 dark:border-paper/10">
        <label className="block">
          {tr('equalGuests', { max: MAX_SHARES })}
          <input
            className={`${fieldClass} sm:w-28`}
            inputMode="numeric"
            value={guests}
            onChange={(e) => setGuests(e.target.value.replace(/\D/g, '').slice(0, 2))}
          />
        </label>
        {shares ? (
          <>
            <ul className="space-y-1">
              {shares.map((amount, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums">
                    {tr('equalShare', { n: i + 1, amount: money(amount) })}
                  </span>
                  <select
                    className={fieldClass}
                    aria-label={tr('equalMethod', { n: i + 1 })}
                    value={how[i] ?? 'cash'}
                    onChange={(e) => {
                      const next = shares.map((_, k) => how[k] ?? 'cash');
                      next[i] = e.target.value as Payment;
                      setHow(next);
                    }}
                  >
                    {PAYMENTS.map((m) => (
                      <option key={m} value={m}>
                        {t(`pay.${m}`)}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="underline"
              onClick={() => {
                const p = partsOfShares(
                  shares,
                  shares.map((_, k) => how[k] ?? 'cash'),
                );
                onChange({
                  cash: p.cash ? formatMinor(p.cash, decimals) : '',
                  card: p.card ? formatMinor(p.card, decimals) : '',
                  other: p.other ? formatMinor(p.other, decimals) : '',
                });
              }}
            >
              {tr('equalUse')}
            </button>
          </>
        ) : null}
      </div>
      <p className={diff === 0 && valid ? 'text-green-700 dark:text-green-400' : 'text-amber-700'}>
        {diff > 0 ? tr('mixedLeft', { amount: money(diff) }) : null}
        {diff < 0 ? tr('mixedOver', { amount: money(-diff) }) : null}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={primaryButton}
          disabled={busy || !valid || diff !== 0}
          onClick={() => onPay(parts)}
        >
          {tr('mixedPay')}
        </button>
        <button type="button" className="underline" onClick={onClose}>
          {tr('mixedBack')}
        </button>
      </div>
    </div>
  );
}
