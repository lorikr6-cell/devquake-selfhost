'use client';

import { useState } from 'react';
import { AutoCheckbox, useT } from '@devquake/ui';
import {
  DAYS_AHEAD_CHOICES,
  MAX_PARTY_CHOICES,
  NOTICE_CHOICES,
  type BookingSettings,
} from '../lib/booking';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/**
 * The owner's online booking: the switch saves itself (rule 13); the limits and the address of the
 * public page sit in a small form with its own Save.
 */
export function BookingSettingsForm({ initial, url }: { initial: BookingSettings; url: string }) {
  const t = useT('booking');
  const [on, setOn] = useState(initial.online);
  const [maxParty, setMaxParty] = useState(String(initial.maxParty));
  const [daysAhead, setDaysAhead] = useState(String(initial.daysAhead));
  const [noticeHours, setNoticeHours] = useState(String(initial.noticeHours));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  return (
    <div className="space-y-3">
      <AutoCheckbox
        checked={on}
        label={t('settingLabel')}
        hint={t('settingHint')}
        messages={{ on: t('settingOn'), off: t('settingOff'), failed: t('failed') }}
        onSave={async (next) => {
          try {
            await call('/api/venue/booking', 'PUT', { online: next }, t('failed'));
            setOn(next);
            return null;
          } catch (err) {
            return errorText(err, t('failed'));
          }
        }}
      />
      {on ? (
        <form
          className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMessage(null);
            try {
              await call(
                '/api/venue/booking',
                'PUT',
                {
                  maxParty: Number(maxParty),
                  daysAhead: Number(daysAhead),
                  noticeHours: Number(noticeHours),
                },
                t('failed'),
              );
              setMessage({ text: t('saved'), ok: true });
            } catch (err) {
              setMessage({ text: errorText(err, t('failed')), ok: false });
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-sm">
            {t('address')}{' '}
            <a href={url} className="font-medium text-quake underline">
              {url}
            </a>
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              {t('maxParty')}
              <select
                className={fieldClass}
                value={maxParty}
                onChange={(e) => setMaxParty(e.target.value)}
              >
                {MAX_PARTY_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              {t('daysAhead')}
              <select
                className={fieldClass}
                value={daysAhead}
                onChange={(e) => setDaysAhead(e.target.value)}
              >
                {DAYS_AHEAD_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              {t('noticeHours')}
              <select
                className={fieldClass}
                value={noticeHours}
                onChange={(e) => setNoticeHours(e.target.value)}
              >
                {NOTICE_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className={primaryButton} disabled={busy}>
              {t('save')}
            </button>
            <Status message={message} />
          </div>
        </form>
      ) : null}
    </div>
  );
}
