'use client';

import { useCallback, useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import type { TakeawayKind, TakeawayStatus } from '../lib/takeaway';
import { useVisibleInterval } from './floor-view';

/** The state of the guest's order; it asks again every 10 s while the page is visible and the order is still open. */
export function TakeawayStatus({
  code,
  kind,
  initial,
  initialEta,
  timeZone,
}: {
  code: string;
  kind: TakeawayKind;
  initial: TakeawayStatus;
  initialEta: string | null;
  timeZone: string;
}) {
  const t = useT('takeaway');
  const locale = useLocale();
  const [status, setStatus] = useState(initial);
  const [eta, setEta] = useState(initialEta);
  const refresh = useCallback(async () => {
    if (status === 'done' || status === 'refused') return;
    const r = await fetch(`/api/takeaway-status/${code}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok) {
      const data = (await r.json()) as { status: TakeawayStatus; etaAt: string | null };
      setStatus(data.status);
      setEta(data.etaAt);
    }
  }, [code, status]);
  useVisibleInterval(refresh, 10_000);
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
    </div>
  );
}
