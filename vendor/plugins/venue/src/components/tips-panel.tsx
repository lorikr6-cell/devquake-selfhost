'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@devquake/ui';
import type { RecentTip } from '../lib/tip-data';
import { formatMinor } from '../lib/model';
import { ding } from './calls-panel';

const SEEN_KEY = 'venue.tips.seen';

/**
 * Tips guests left by card after paying (the last few hours): the table and the amount, with a sound for a new one.
 * "Got it" hides what this device has seen (kept on the device); the tips stay in the closing either way.
 */
export function TipsPanel({
  tips,
  currency,
  decimals,
}: {
  tips: RecentTip[];
  currency: string;
  decimals: number;
}) {
  const t = useT('cardpay');
  const [seenIds, setSeenIds] = useState<number[] | null>(null);
  const known = useRef<Set<number> | null>(null);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]');
      setSeenIds(Array.isArray(raw) ? raw.filter((x): x is number => typeof x === 'number') : []);
    } catch {
      setSeenIds([]);
    }
  }, []);
  useEffect(() => {
    if (known.current && tips.some((x) => !known.current!.has(x.id))) ding();
    known.current = new Set(tips.map((x) => x.id));
  }, [tips]);

  const shown = seenIds === null ? [] : tips.filter((x) => !seenIds.includes(x.id));
  if (!shown.length) return null;
  function dismiss() {
    // Keep only ids that are still listed, so the list on the device never grows.
    const next = tips.map((x) => x.id);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      // Private mode: it is only hidden until the next visit.
    }
    setSeenIds(next);
  }
  return (
    <div
      role="status"
      className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm dark:border-emerald-700 dark:bg-emerald-950/40"
    >
      <p className="font-semibold">💶 {t('tipNoticeTitle')}</p>
      <ul className="mt-1 space-y-0.5">
        {shown.map((x) => (
          <li key={x.id} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{x.tableName}</span>
            <span>
              +{formatMinor(x.amountMinor, decimals)} {currency}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={dismiss} className="mt-2 text-xs underline hover:text-quake">
        {t('tipNoticeDismiss')}
      </button>
    </div>
  );
}
