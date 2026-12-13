'use client';

import { useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import { RefundHint } from './refund-hint';
import { StripeHelp } from './stripe-help';
import type { CardAccount } from '../lib/card-payments-data';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/**
 * The venue's own Stripe keys for card payments at the table (ADR 0119, stage 1: keys and the switch). The
 * keys are sent once and never come back: the page only shows what the server saved as a hint.
 */
export function CardPaymentsForm({
  initial,
  webhookUrl,
  flagged,
  timeZone,
  currency,
  decimals,
}: {
  initial: CardAccount;
  /** The address to add as the webhook endpoint in Stripe. */
  webhookUrl: string;
  /** Bills with money that arrived online but could not be applied (ISO times). */
  flagged: {
    id: number;
    tableName: string | null;
    at: string;
    flag: string;
    payments: { sessionId: string; amountMinor: number }[];
  }[];
  timeZone: string;
  currency: string;
  decimals: number;
}) {
  const t = useT('cardpay');
  const locale = useLocale();
  const [account, setAccount] = useState(initial);
  const [apiKey, setApiKey] = useState('');
  const [webhook, setWebhook] = useState('');
  const [enabled, setEnabled] = useState(initial.enabled);
  const [open, setOpen] = useState(flagged);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function send(body: Record<string, unknown>, done: string): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const next = await call<CardAccount>('/api/venue/card-payments', 'PUT', body, t('failed'));
      setAccount(next);
      setEnabled(next.enabled);
      setApiKey('');
      setWebhook('');
      setMessage({ text: done, ok: true });
      return true;
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
      return false;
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
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">{t('title')}</h2>
        <StripeHelp webhookUrl={webhookUrl} />
      </div>
      <p className="text-sm opacity-70">{t('hint')}</p>
      <p className="text-sm">
        {t('webhookUrl')}: <code className="break-all select-all">{webhookUrl}</code>
      </p>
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
      {open.length > 0 ? (
        <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
          <h3 className="font-semibold">{t('attentionTitle')}</h3>
          <ul className="space-y-2">
            {open.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-2">
                <span>
                  {b.tableName ? `${b.tableName} · ` : ''}
                  {formatDateTime(b.at, timeZone, 'datetime', locale)}:{' '}
                  {b.flag === 'amountDiffers' ? t('flagAmountDiffers') : t('flagBillClosed')}
                  <RefundHint
                    payments={b.payments}
                    currency={currency}
                    decimals={decimals}
                    mode={account.mode}
                  />
                </span>
                <button
                  type="button"
                  className="underline"
                  disabled={busy}
                  onClick={() => {
                    void send({ clearFlag: b.id }, t('done')).then((ok) => {
                      if (ok) setOpen((list) => list.filter((x) => x.id !== b.id));
                    });
                  }}
                >
                  {t('attentionDone')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}
