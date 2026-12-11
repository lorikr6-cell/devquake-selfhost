'use client';

import { useState } from 'react';
import { LOCALE_TAGS, useLocale, useT } from '@devquake/ui';
import type { WeekHours } from '../lib/availability';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/** The owner's opening hours: seven days, each with an opening and a closing time or closed. One Save. */
export function OpeningHoursForm({ initial }: { initial: WeekHours }) {
  const t = useT('booking');
  const locale = useLocale();
  const [week, setWeek] = useState<WeekHours>(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  // 2024-01-01 was a Monday.
  const dayName = (i: number) =>
    new Intl.DateTimeFormat(LOCALE_TAGS[locale], { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    );
  const set = (i: number, next: WeekHours[number]) =>
    setWeek((w) => w.map((d, j) => (j === i ? next : d)));
  return (
    <form
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await call('/api/venue/hours', 'PUT', { week }, t('failed'));
          setMessage({ text: t('hoursSaved'), ok: true });
        } catch (err) {
          setMessage({ text: errorText(err, t('failed')), ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="font-semibold">{t('hoursTitle')}</h3>
      <p className="text-sm opacity-70">{t('hoursHint')}</p>
      <ul className="space-y-2">
        {week.map((h, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3 text-sm">
            <span className="w-28 font-medium">{dayName(i)}</span>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={h === null}
                onChange={(e) =>
                  set(i, e.target.checked ? null : { opens: '10:00', closes: '23:00' })
                }
              />
              {t('closed')}
            </label>
            {h ? (
              <>
                <label className="flex items-center gap-1">
                  {t('opens')}
                  <input
                    type="time"
                    required
                    className={`${fieldClass} !mt-0 !w-auto`}
                    value={h.opens}
                    onChange={(e) => set(i, { ...h, opens: e.target.value })}
                  />
                </label>
                <label className="flex items-center gap-1">
                  {t('closes')}
                  <input
                    type="time"
                    required
                    className={`${fieldClass} !mt-0 !w-auto`}
                    value={h.closes}
                    onChange={(e) => set(i, { ...h, closes: e.target.value })}
                  />
                </label>
              </>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('hoursSave')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
