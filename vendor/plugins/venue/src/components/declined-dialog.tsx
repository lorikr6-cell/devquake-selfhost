'use client';

import { useEffect, useRef, useState } from 'react';
import { CloseIcon, useT } from '@devquake/ui';
import type { DeclineReason } from '../lib/stripe';
import { primaryButton } from './client';

/**
 * The warning on the table's screen when a guest's card payment was declined: the kind of reason and what to do.
 * Shown once per decline on this device (the time of the decline is remembered for the browser tab).
 */
export function DeclinedDialog({
  billId,
  decline,
}: {
  billId: number;
  decline: { reason: DeclineReason; at: number } | null;
}) {
  const t = useT('cardpay');
  const dialog = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState<{ reason: DeclineReason; at: number } | null>(null);

  useEffect(() => {
    if (!decline) return;
    const key = `venue-declined-${billId}`;
    if (Number(window.sessionStorage.getItem(key) ?? 0) >= decline.at) return;
    window.sessionStorage.setItem(key, String(decline.at));
    setShown(decline);
    if (!dialog.current?.open) dialog.current?.showModal();
    navigator.vibrate?.(200);
  }, [billId, decline]);

  const reasons: Record<DeclineReason, string> = {
    funds: t('declinedFunds'),
    limit: t('declinedLimit'),
    expired: t('declinedExpired'),
    cvc: t('declinedCvc'),
    number: t('declinedNumber'),
    auth: t('declinedAuth'),
    processing: t('declinedProcessing'),
    declined: t('declinedOther'),
  };

  return (
    <dialog
      ref={dialog}
      aria-label={t('declinedTitle')}
      className="m-auto w-[26rem] max-w-[92vw] rounded-xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/60 dark:bg-ink dark:text-paper"
    >
      <div className="flex items-center justify-between gap-3 border-b border-ink/10 bg-amber-100 px-5 py-3 text-amber-950 dark:border-paper/10 dark:bg-amber-950/60 dark:text-amber-100">
        <h2 className="font-display text-lg font-bold">⚠️ {t('declinedTitle')}</h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label={t('helpClose')}
          title={t('helpClose')}
          className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-ink/10"
        >
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="space-y-3 px-5 py-4">
        <p className="font-semibold">{shown ? reasons[shown.reason] : null}</p>
        <p className="text-sm">{t('declinedNote')}</p>
        <button type="button" className={primaryButton} onClick={() => dialog.current?.close()}>
          {t('declinedOk')}
        </button>
      </div>
    </dialog>
  );
}
