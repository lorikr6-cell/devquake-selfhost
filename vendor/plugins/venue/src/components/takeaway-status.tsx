'use client';

import { useCallback, useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import type { TakeawayKind, TakeawayStatus } from '../lib/takeaway';
import { call, errorText, primaryButton } from './client';
import { useVisibleInterval } from './floor-view';

/** The state of the guest's order; it asks again every 10 s while the page is visible and the order is still open. */
export function TakeawayStatus({
  code,
  kind,
  initial,
  initialEta,
  timeZone,
  initialPaid,
  canPay,
  returned,
}: {
  code: string;
  kind: TakeawayKind;
  initial: TakeawayStatus;
  initialEta: string | null;
  timeZone: string;
  initialPaid: boolean;
  /** Card payment is offered for this order. */
  canPay: boolean;
  /** The guest just came back from Stripe's page (the confirmation may take a few seconds). */
  returned: boolean;
}) {
  const t = useT('takeaway');
  const locale = useLocale();
  const [status, setStatus] = useState(initial);
  const [eta, setEta] = useState(initialEta);
  const [paid, setPaid] = useState(initialPaid);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const data = await call<{ url: string }>(
        `/api/takeaway-pay/${code}`,
        'POST',
        {},
        t('failed'),
      );
      window.location.assign(data.url);
    } catch (err) {
      setError(errorText(err, t('failed')));
      setBusy(false);
    }
  }
  const refresh = useCallback(async () => {
    // A refused or handed-over order does not change any more.
    if (status === 'done' || status === 'refused') return;
    const r = await fetch(`/api/takeaway-status/${code}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok) {
      const data = (await r.json()) as {
        status: TakeawayStatus;
        etaAt: string | null;
        paid: boolean;
      };
      setPaid(data.paid);
      setStatus(data.status);
      setEta(data.etaAt);
    }
  }, [code, status]);
  // Just back from paying: look again quickly.
  useVisibleInterval(refresh, returned && !paid ? 3_000 : 10_000);
  const open =
    status === 'unpaid' || status === 'waiting' || status === 'accepted' || status === 'ready';
  const text =
    status === 'ready'
      ? t(kind === 'delivery' ? 'sReadyDelivery' : 'sReadyPickup')
      : t(`s${status[0]!.toUpperCase()}${status.slice(1)}`);
  return (
    <div aria-live="polite">
      <p className="text-lg font-semibold">{text}</p>
      {eta && status === 'accepted' ? (
        <p className="text-sm">
          {t('etaLine', { time: formatDateTime(eta, timeZone, 'time', locale) })}
        </p>
      ) : null}
      {paid ? (
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
          💳 ✅ {t(status === 'refused' ? 'paidRefused' : 'paidGuest')}
        </p>
      ) : null}
      {!paid && returned && open ? <p className="text-sm">{t('payChecking')}</p> : null}
      {!paid && canPay && open ? (
        <div className="mt-2 space-y-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void pay()}
            className={primaryButton}
          >
            {t('payNow')}
          </button>
          <p className="text-xs opacity-70">{t('payStripe')}</p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
