'use client';

import { useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import type { GiftCard } from '../lib/gift-data';
import { showCode } from '../lib/gift-cards';
import { formatMinor, parsePrice } from '../lib/model';
import { call, dangerLink, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/** Sell gift cards at the till and (managers) see and cancel them. A new card's code is shown after the sale. */
export function GiftCardsView({
  initial,
  manager,
  currency,
  decimals,
  timeZone,
}: {
  initial: GiftCard[];
  manager: boolean;
  currency: string;
  decimals: number;
  timeZone: string;
}) {
  const t = useT('gift');
  const locale = useLocale();
  const [cards, setCards] = useState(initial);
  const [amount, setAmount] = useState('');
  const [payment, setPayment] = useState<'cash' | 'card' | 'other'>('cash');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [sold, setSold] = useState<GiftCard | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  const shown = cards.filter(
    (c) =>
      !query.trim() || showCode(c.code).includes(query.trim().toUpperCase().replace(/\s/g, '')),
  );
  return (
    <div className="space-y-6">
      <form
        className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
        onSubmit={async (e) => {
          e.preventDefault();
          const minor = parsePrice(amount, decimals);
          if (minor === null || minor <= 0) {
            setMessage({ text: t('amountBad'), ok: false });
            return;
          }
          setBusy(true);
          setMessage(null);
          try {
            const r = await call<{ card: GiftCard }>(
              '/api/floor/gift-cards',
              'POST',
              { amountMinor: minor, payment },
              t('failed'),
            );
            setSold(r.card);
            setCards((cs) => [r.card, ...cs]);
            setAmount('');
          } catch (err) {
            setMessage({ text: errorText(err, t('failed')), ok: false });
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="font-semibold">{t('sellTitle')}</h2>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label>
            {t('amount')} ({currency})
            <input
              className={`${fieldClass} !w-32`}
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label>
            {t('paidBy')}
            <select
              className={fieldClass}
              value={payment}
              onChange={(e) => setPayment(e.target.value as typeof payment)}
            >
              <option value="cash">{t('cash')}</option>
              <option value="card">{t('card')}</option>
              <option value="other">{t('other')}</option>
            </select>
          </label>
          <button type="submit" className={primaryButton} disabled={busy}>
            {t('sell')}
          </button>
        </div>
        <Status message={message} />
        {sold ? (
          <p className="rounded bg-quake/10 p-3">
            {t('sold', { amount: money(sold.initial) })}{' '}
            <strong className="font-mono text-xl tracking-wider">{showCode(sold.code)}</strong>
            <span className="block text-sm opacity-70">{t('soldHint')}</span>
          </p>
        ) : null}
      </form>

      {manager ? (
        <section className="space-y-3">
          <h2 className="font-semibold">{t('listTitle')}</h2>
          <input
            className={`${fieldClass} !w-64`}
            placeholder={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {shown.length === 0 ? <p className="text-sm opacity-70">{t('none')}</p> : null}
          <ul className="space-y-2">
            {shown.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center gap-3 rounded border border-ink/10 p-3 text-sm dark:border-paper/10"
              >
                <span className="font-mono text-base tracking-wider">{showCode(c.code)}</span>
                <span>
                  {c.voided ? t('voided') : t('left', { amount: money(c.balance) })} ·{' '}
                  {t('initial', { amount: money(c.initial) })}
                </span>
                <span className="opacity-70">
                  {t('soldBy', {
                    date: formatDateTime(c.soldAt, timeZone, 'datetime', locale),
                    name: c.soldBy,
                  })}
                </span>
                {!c.voided && c.balance > 0 ? (
                  <button
                    type="button"
                    className={`ml-auto ${dangerLink}`}
                    onClick={async () => {
                      if (!window.confirm(t('voidConfirm'))) return;
                      try {
                        await call(
                          `/api/floor/gift-cards/${c.id}`,
                          'DELETE',
                          undefined,
                          t('failed'),
                        );
                        setCards((cs) =>
                          cs.map((x) => (x.id === c.id ? { ...x, balance: 0, voided: true } : x)),
                        );
                        setMessage({ text: t('voidDone'), ok: true });
                      } catch (err) {
                        setMessage({ text: errorText(err, t('failed')), ok: false });
                      }
                    }}
                  >
                    {t('void')}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
