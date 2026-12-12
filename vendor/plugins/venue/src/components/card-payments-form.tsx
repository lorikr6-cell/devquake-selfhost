'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import type { CardAccount } from '../lib/card-payments-data';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/**
 * The venue's own Stripe keys for card payments at the table (ADR 0119, stage 1: keys and the switch). The
 * keys are sent once and never come back: the page only shows what the server saved as a hint.
 */
export function CardPaymentsForm({ initial }: { initial: CardAccount }) {
  const t = useT('cardpay');
  const [account, setAccount] = useState(initial);
  const [apiKey, setApiKey] = useState('');
  const [webhook, setWebhook] = useState('');
  const [enabled, setEnabled] = useState(initial.enabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      const next = await call<CardAccount>('/api/venue/card-payments', 'PUT', body, t('failed'));
      setAccount(next);
      setEnabled(next.enabled);
      setApiKey('');
      setWebhook('');
      setMessage({ text: done, ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-3"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        void send({ apiKey, webhookSecret: webhook, enabled }, t('done'));
      }}
    >
      <h2 className="font-semibold">{t('title')}</h2>
      <p className="text-sm opacity-70">{t('hint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t('apiKey')}
          <input
            className={fieldClass}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <span className="mt-1 block text-xs opacity-70">
            {account.hasApiKey
              ? `${t('saved', { hint: account.apiKeyHint ?? '' })} · ${t(account.mode === 'live' ? 'modeLive' : 'modeTest')} · ${t('keepHint')}`
              : t('notSaved')}
          </span>
        </label>
        <label className="block text-sm">
          {t('webhook')}
          <input
            className={fieldClass}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={webhook}
            onChange={(e) => setWebhook(e.target.value)}
          />
          <span className="mt-1 block text-xs opacity-70">
            {account.hasWebhookSecret
              ? `${t('saved', { hint: account.webhookHint ?? '' })} · ${t('keepHint')}`
              : t('notSaved')}
          </span>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        {t('enable')}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('save')}
        </button>
        {account.hasApiKey || account.hasWebhookSecret ? (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t('removeConfirm'))) void send({ remove: true }, t('removed'));
            }}
          >
            {t('remove')}
          </button>
        ) : null}
        <Status message={message} />
      </div>
    </form>
  );
}
