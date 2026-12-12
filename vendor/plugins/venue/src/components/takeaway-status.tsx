'use client';

import { useCallback, useState } from 'react';
import { useT } from '@devquake/ui';
import type { TakeawayKind, TakeawayStatus } from '../lib/takeaway';
import { useVisibleInterval } from './floor-view';

/** The state of the guest's order; it asks again every 10 s while the page is visible and the order is still open. */
export function TakeawayStatus({
  code,
  kind,
  initial,
}: {
  code: string;
  kind: TakeawayKind;
  initial: TakeawayStatus;
}) {
  const t = useT('takeaway');
  const [status, setStatus] = useState(initial);
  const refresh = useCallback(async () => {
    if (status === 'done' || status === 'refused') return;
    const r = await fetch(`/api/takeaway-status/${code}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok) setStatus(((await r.json()) as { status: TakeawayStatus }).status);
  }, [code, status]);
  useVisibleInterval(refresh, 10_000);
  const text =
    status === 'ready'
      ? t(kind === 'delivery' ? 'sReadyDelivery' : 'sReadyPickup')
      : t(`s${status[0]!.toUpperCase()}${status.slice(1)}`);
  return (
    <p className="text-lg font-semibold" aria-live="polite">
      {text}
    </p>
  );
}
