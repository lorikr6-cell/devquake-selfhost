'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { formatMinor } from '../lib/model';

/**
 * What to refund for a flagged online payment: the amount and Stripe's payment number to search in the
 * dashboard (one tap copies it), and a link to the dashboard's payments in the venue's mode. The refund itself is
 * made in Stripe: the venue's own account.
 */
export function RefundHint({
  payments,
  currency,
  decimals,
  mode,
}: {
  payments: { sessionId: string; amountMinor: number }[];
  currency: string;
  decimals: number;
  mode: 'test' | 'live';
}) {
  const t = useT('cardpay');
  const [copied, setCopied] = useState('');
  if (!payments.length) return null;
  const url = `https://dashboard.stripe.com/${mode === 'test' ? 'test/' : ''}payments`;
  return (
    <div className="mt-1 space-y-1">
      {payments.map((p) => (
        <p key={p.sessionId} className="flex flex-wrap items-center gap-2">
          <span className="font-medium">
            {t('refundLine', { amount: `${formatMinor(p.amountMinor, decimals)} ${currency}` })}
          </span>
          <code className="break-all rounded bg-ink/5 px-1 text-xs dark:bg-paper/10">
            {p.sessionId}
          </code>
          <button
            type="button"
            className="underline"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(p.sessionId)
                .then(() => setCopied(p.sessionId))
                .catch(() => undefined);
            }}
          >
            {copied === p.sessionId ? t('copied') : t('copyId')}
          </button>
        </p>
      ))}
      <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
        {t('openStripe')}
      </a>
    </div>
  );
}
