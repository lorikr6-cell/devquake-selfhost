'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import type { LegalDetails } from '../lib/receipt';
import { regLabelKey, taxLabelKey } from '../lib/receipt';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/**
 * The seller's details for the printed payment note: legal name, address and tax number are required for it
 * (EU VAT Directive); the registration number, phone, serial prefix and a closing line are optional.
 */
export function LegalForm({ initial, country }: { initial: LegalDetails; country: string }) {
  const t = useT('receipt');
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const set = (k: keyof LegalDetails) => (e: { target: { value: string } }) =>
    setV({ ...v, [k]: e.target.value });
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await call('/api/venue/legal', 'PUT', v, t('failed'));
          setMessage({ text: t('legalSaved'), ok: true });
        } catch (err) {
          setMessage({ text: errorText(err, t('failed')), ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-semibold">{t('legalTitle')}</h2>
      <p className="text-sm opacity-70">{t('legalHint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm sm:col-span-2">
          {t('legalName')} *
          <input
            className={fieldClass}
            maxLength={160}
            value={v.legalName}
            onChange={set('legalName')}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          {t('address')} *
          <input
            className={fieldClass}
            maxLength={240}
            value={v.address}
            onChange={set('address')}
          />
        </label>
        <label className="block text-sm">
          {t(taxLabelKey(country))} *
          <input className={fieldClass} maxLength={40} value={v.taxId} onChange={set('taxId')} />
        </label>
        <label className="block text-sm">
          {t(regLabelKey(country))}
          <input className={fieldClass} maxLength={40} value={v.regNo} onChange={set('regNo')} />
        </label>
        <label className="block text-sm">
          {t('phone')}
          <input className={fieldClass} maxLength={40} value={v.phone} onChange={set('phone')} />
        </label>
        <label className="block text-sm">
          {t('prefix')}
          <input
            className={fieldClass}
            maxLength={8}
            value={v.prefix}
            pattern="[A-Za-z0-9\-/.]*"
            onChange={set('prefix')}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          {t('footer')}
          <input className={fieldClass} maxLength={240} value={v.footer} onChange={set('footer')} />
        </label>
      </div>
      <p className="text-xs opacity-70">{t('prefixHint')}</p>
      <div className="flex items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('save')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
