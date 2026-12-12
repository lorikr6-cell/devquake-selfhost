'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { PrintButton } from './print-button';

/**
 * The venue page's address as a QR code to print (for the door, the table or the bill) and a link to copy. The QR is
 * our own SVG made on the server from the address; only this card prints (the rest of the page has `print:hidden`).
 */
export function LandingShare({
  url,
  qr,
  name,
  on,
}: {
  url: string;
  qr: string;
  name: string;
  on: boolean;
}) {
  const t = useT('landing');
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  return (
    <div className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10 print:border-0">
      <h2 className="font-semibold print:hidden">{t('shareTitle')}</h2>
      <p className="text-sm text-ink/70 dark:text-paper/70 print:hidden">
        {on ? t('shareHint') : t('shareOffline')}
      </p>
      <div className="mx-auto w-56 rounded-xl border border-ink/15 bg-white p-4 text-center text-black print:w-96 print:border-black">
        <p className="text-lg font-bold">{name}</p>
        <div
          className="mx-auto my-2 w-full bg-white"
          // Our own SVG from the page's address (no user content).
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="text-xs">{t('qrScan')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <PrintButton label={t('printQr')} />
        <button
          type="button"
          className="rounded-md border border-ink/20 px-3 py-2 text-sm dark:border-paper/20"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied('yes');
            } catch {
              setCopied('no');
            }
          }}
        >
          {t('copyLink')}
        </button>
        {copied ? (
          <span role={copied === 'yes' ? 'status' : 'alert'} className="text-sm">
            {copied === 'yes' ? t('copied') : t('copyFailed')}
          </span>
        ) : null}
      </div>
    </div>
  );
}
