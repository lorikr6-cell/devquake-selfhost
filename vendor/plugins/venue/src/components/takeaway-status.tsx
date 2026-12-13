'use client';

import { useCallback, useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import type { MoneyBack, PaidBy, TakeawayKind, TakeawayStatus } from '../lib/takeaway';
import { call, errorText, primaryButton } from './client';
import { useVisibleInterval } from './floor-view';
import { PaidLabel } from './paid-label';

/** The state of the guest's order; it asks again every 10 s while the page is visible and the order is still open. */
export function TakeawayStatus({
  code,
  kind,
  initial,
  initialEta,
  timeZone,
  initialPaidBy,
  canPay,
  returned,
  initialReason,
  initialMoneyBack,
}: {
  code: string;
  kind: TakeawayKind;
  initial: TakeawayStatus;
  initialEta: string | null;
  timeZone: string;
  initialPaidBy: PaidBy | null;
  /** Card payment is offered for this order. */
  canPay: boolean;
  /** The guest just came back from Stripe's page (the confirmation may take a few seconds). */
  returned: boolean;
  /** Why the venue cancelled or refunded the order; null: it did not. */
  initialReason: string | null;
  initialMoneyBack: MoneyBack | null;
}) {
  const t = useT('takeaway');
  const locale = useLocale();
  const [status, setStatus] = useState(initial);
  const [eta, setEta] = useState(initialEta);
  const [paidWith, setPaidWith] = useState(initialPaidBy);
  const paid = paidWith !== null;
  const [reason, setReason] = useState(initialReason);
  const [moneyBack, setMoneyBack] = useState(initialMoneyBack);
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
    // A refused order does not change any more, nor a handed-over one once its payment is recorded.
    if (status === 'refused' || status === 'cancelled' || (status === 'done' && paid)) return;
    const r = await fetch(`/api/takeaway-status/${code}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok) {
      const data = (await r.json()) as {
        status: TakeawayStatus;
        etaAt: string | null;
        paidBy: PaidBy | null;
        reason: string | null;
        moneyBack: MoneyBack | null;
      };
      setReason(data.reason);
      setMoneyBack(data.moneyBack);
      setPaidWith(data.paidBy);
      setStatus(data.status);
      setEta(data.etaAt);
    }
  }, [code, status, paid]);
  // Just back from paying: look again quickly.
  useVisibleInterval(refresh, returned && !paid ? 3_000 : 10_000);
  const open =
    status === 'unpaid' || status === 'waiting' || status === 'accepted' || status === 'ready';
  const text = reason
    ? t(status === 'done' ? 'sRefunded' : 'sCancelled')
    : status === 'ready'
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
      {reason || moneyBack ? (
        <div className="mt-1 space-y-1">
          {reason ? <p className="text-sm">“{reason}”</p> : null}
          {moneyBack ? (
            <p className="text-sm font-medium">
              {t(
                moneyBack === 'stripe'
                  ? 'guestRefundCard'
                  : moneyBack === 'due'
                    ? 'guestRefundDue'
                    : 'guestRefundHand',
              )}
            </p>
          ) : null}
        </div>
      ) : paid ? (
        <p className="mt-2">
          {status === 'refused' ? (
            <span className="text-sm font-medium text-red-700">{t('paidRefused')}</span>
          ) : (
            <PaidLabel
              text={t(
                paidWith === 'online'
                  ? 'payDone'
                  : paidWith === 'cash'
                    ? 'paidCash'
                    : paidWith === 'card'
                      ? 'paidCard'
                      : 'paidOther',
              )}
            />
          )}
        </p>
      ) : status !== 'unpaid' && status !== 'refused' && status !== 'cancelled' ? (
        <p className="text-sm">{t('payOnHandover')}</p>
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
