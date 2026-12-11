'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { call, errorText, primaryButton } from './client';

/** The guest's own booking: its state, and a button to cancel it while that is still possible. */
export function BookingCancel({ code, canCancel }: { code: string; canCancel: boolean }) {
  const t = useT('booking');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (done) return <p role="status">{t('cancelled')}</p>;
  if (!canCancel) return null;
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`${primaryButton} bg-red-700`}
        disabled={busy}
        onClick={async () => {
          if (!window.confirm(t('confirmCancel'))) return;
          setBusy(true);
          setError('');
          try {
            await call(`/api/booking/${code}`, 'POST', { action: 'cancel' }, t('failed'));
            setDone(true);
          } catch (err) {
            setError(errorText(err, t('failed')));
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('cancel')}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
