'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { MAIL_PLACEHOLDERS } from '../lib/booking-mail';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/**
 * The owner's texts for the emails a guest gets when a booking request is accepted or declined. Empty keeps
 * the friendly default, shown in grey as the field's hint. One Save for both.
 */
export function BookingMailForm({
  initial,
  defaults,
}: {
  initial: { accept: string | null; decline: string | null };
  defaults: { accept: string; decline: string };
}) {
  const t = useT('booking');
  const [accept, setAccept] = useState(initial.accept ?? '');
  const [decline, setDecline] = useState(initial.decline ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  return (
    <form
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await call('/api/venue/booking-mail', 'PUT', { accept, decline }, t('failed'));
          setMessage({ text: t('mailSaved'), ok: true });
        } catch (err) {
          setMessage({ text: errorText(err, t('failed')), ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="font-semibold">{t('mailTitle')}</h3>
      <p className="text-sm opacity-70">
        {t('mailHint')}{' '}
        {MAIL_PLACEHOLDERS.map((p) => (
          <code key={p} className="mr-1 rounded bg-ink/5 px-1 dark:bg-paper/10">{`{${p}}`}</code>
        ))}
      </p>
      <label className="block text-sm">
        {t('mailAcceptLabel')}
        <textarea
          className={fieldClass}
          rows={4}
          maxLength={1500}
          value={accept}
          placeholder={defaults.accept}
          onChange={(e) => setAccept(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        {t('mailDeclineLabel')}
        <textarea
          className={fieldClass}
          rows={4}
          maxLength={1500}
          value={decline}
          placeholder={defaults.decline}
          onChange={(e) => setDecline(e.target.value)}
        />
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('mailSave')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
