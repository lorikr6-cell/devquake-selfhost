'use client';

import { useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import type { LoyaltyCard } from '../lib/loyalty-data';
import { cleanCardCode, showCardCode } from '../lib/loyalty';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

interface Looked {
  card: LoyaltyCard;
  status: { stamps: number; needed: number; ready: boolean; missing: number };
  reward: string;
}

/**
 * Loyalty cards at the till: make a card (its code goes to the guest), look one up, give the reward; managers also
 * see the list of cards.
 */
export function LoyaltyView({
  initial,
  start,
  manager,
  needed,
  reward,
  slug,
  timeZone,
}: {
  initial: LoyaltyCard[];
  start: LoyaltyCard | null;
  manager: boolean;
  needed: number;
  reward: string;
  slug: string;
  timeZone: string;
}) {
  const t = useT('loyalty');
  const locale = useLocale();
  const [cards, setCards] = useState(initial);
  const [code, setCode] = useState(start ? showCardCode(start.code) : '');
  const [looked, setLooked] = useState<Looked | null>(
    start
      ? {
          card: start,
          status: {
            stamps: start.stamps,
            needed,
            ready: start.stamps >= needed,
            missing: Math.max(0, needed - start.stamps),
          },
          reward,
        }
      : null,
  );
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [made, setMade] = useState<LoyaltyCard | null>(null);
  const guestUrl = (c: LoyaltyCard) => `${window.location.origin}/l/${slug}/${c.code}`;
  const shown = cards.filter(
    (c) =>
      !query.trim() || showCardCode(c.code).includes(query.trim().toUpperCase().replace(/\s/g, '')),
  );
  const stampsOf = (l: Looked) => t('stamps', { stamps: l.status.stamps, needed: l.status.needed });

  async function look(raw: string) {
    const clean = cleanCardCode(raw);
    setMessage(null);
    if (!clean) {
      setLooked(null);
      setMessage({ text: t('notFound'), ok: false });
      return;
    }
    setBusy(true);
    try {
      const r = await call<{ card: LoyaltyCard; status: Looked['status']; reward: string }>(
        `/api/floor/loyalty/${clean}`,
        'GET',
        undefined,
        t('failed'),
      );
      setLooked({ card: r.card, status: r.status, reward: r.reward });
    } catch (err) {
      setLooked(null);
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('newTitle')}</h2>
        <button
          type="button"
          className={primaryButton}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMessage(null);
            try {
              const r = await call<{ card: LoyaltyCard }>(
                '/api/floor/loyalty',
                'POST',
                {},
                t('failed'),
              );
              setMade(r.card);
              setCards((cs) => [r.card, ...cs]);
            } catch (err) {
              setMessage({ text: errorText(err, t('failed')), ok: false });
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('newCard')}
        </button>
        {made ? (
          <p className="rounded bg-quake/10 p-3">
            {t('newDone')}{' '}
            <strong className="font-mono text-xl tracking-wider">{showCardCode(made.code)}</strong>
            <span className="block text-sm opacity-70">{t('newHint')}</span>
            <span className="block text-sm break-all">
              {t('guestLink')} {guestUrl(made)}
            </span>
          </p>
        ) : null}
      </section>

      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('lookupTitle')}</h2>
        <form
          className="flex flex-wrap items-end gap-3 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void look(code);
          }}
        >
          <label>
            {t('code')}
            <input
              className={`${fieldClass} !w-48 uppercase`}
              value={code}
              maxLength={12}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button type="submit" className={primaryButton} disabled={busy || !code.trim()}>
            {t('lookup')}
          </button>
        </form>
        <Status message={message} />
        {looked ? (
          <div className="space-y-2 rounded bg-quake/10 p-3">
            <p>
              <strong className="font-mono text-xl tracking-wider">
                {showCardCode(looked.card.code)}
              </strong>{' '}
              · {stampsOf(looked)}
              {looked.card.rewardsGiven > 0
                ? ` · ${t('rewards', { count: looked.card.rewardsGiven })}`
                : ''}
            </p>
            <p className="font-semibold">
              {looked.status.ready
                ? t('ready', { reward: looked.reward })
                : t('missing', { missing: looked.status.missing, reward: looked.reward })}
            </p>
            {looked.status.ready ? (
              <button
                type="button"
                className={primaryButton}
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm(t('giveConfirm', { needed: looked.status.needed }))) return;
                  setBusy(true);
                  try {
                    const r = await call<{
                      card: LoyaltyCard;
                      status: Looked['status'];
                      reward: string;
                    }>(`/api/floor/loyalty/${looked.card.code}`, 'POST', {}, t('failed'));
                    setLooked({ card: r.card, status: r.status, reward: r.reward });
                    setCards((cs) => cs.map((c) => (c.id === r.card.id ? r.card : c)));
                    setMessage({ text: t('given', { stamps: r.status.stamps }), ok: true });
                  } catch (err) {
                    setMessage({ text: errorText(err, t('failed')), ok: false });
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {t('give')}
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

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
                <span className="font-mono text-base tracking-wider">{showCardCode(c.code)}</span>
                <span>{t('stamps', { stamps: c.stamps, needed })}</span>
                {c.rewardsGiven > 0 ? <span>{t('rewards', { count: c.rewardsGiven })}</span> : null}
                <span className="opacity-70">
                  {t('created', {
                    date: formatDateTime(c.createdAt, timeZone, 'datetime', locale),
                    name: c.createdBy,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
