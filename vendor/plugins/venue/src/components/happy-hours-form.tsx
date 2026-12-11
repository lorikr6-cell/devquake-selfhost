'use client';

import { useMemo, useState } from 'react';
import { LOCALE_TAGS, useLocale, useT } from '@devquake/ui';
import { MAX_RULES, type HappyRule } from '../lib/happy-hours';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/** The owner's happy hours: timed percentages off the menu or a category, and the venue's time zone. One Save. */
export function HappyHoursForm({
  initial,
  timeZone,
  categories,
}: {
  initial: HappyRule[];
  timeZone: string | null;
  categories: { id: number; name: string }[];
}) {
  const t = useT('happy');
  const locale = useLocale();
  const [rules, setRules] = useState<HappyRule[]>(initial);
  // Suggested: the owner's own zone, until they have saved one.
  const [zone, setZone] = useState(
    timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
  );
  const zones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone');
    } catch {
      return [];
    }
  }, []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  // 2024-01-01 was a Monday.
  const dayName = (i: number) =>
    new Intl.DateTimeFormat(LOCALE_TAGS[locale], { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    );
  const set = (i: number, patch: Partial<HappyRule>) =>
    setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <form
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await call('/api/venue/happy-hours', 'PUT', { rules, timeZone: zone }, t('failed'));
          setMessage({ text: t('saved'), ok: true });
        } catch (err) {
          setMessage({ text: errorText(err, t('failed')), ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="font-semibold">{t('title')}</h3>
      <p className="text-sm opacity-70">{t('hint')}</p>
      <label className="block text-sm">
        {t('zone')}
        <input
          className={fieldClass}
          list="venue-zones"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          required
        />
        <datalist id="venue-zones">
          {zones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
        <span className="block text-xs opacity-60">{t('zoneHint')}</span>
      </label>
      {rules.length === 0 ? <p className="text-sm opacity-70">{t('none')}</p> : null}
      <ul className="space-y-3">
        {rules.map((r, i) => (
          <li
            key={i}
            className="space-y-2 rounded border border-ink/10 p-3 text-sm dark:border-paper/10"
          >
            <div className="flex flex-wrap items-end gap-3">
              <label>
                {t('name')}
                <input
                  className={fieldClass}
                  maxLength={60}
                  required
                  value={r.name}
                  onChange={(e) => set(i, { name: e.target.value })}
                />
              </label>
              <label>
                {t('from')}
                <input
                  type="time"
                  required
                  className={`${fieldClass} !w-auto`}
                  value={r.start}
                  onChange={(e) => set(i, { start: e.target.value })}
                />
              </label>
              <label>
                {t('to')}
                <input
                  type="time"
                  required
                  className={`${fieldClass} !w-auto`}
                  value={r.end}
                  onChange={(e) => set(i, { end: e.target.value })}
                />
              </label>
              <label>
                {t('percent')}
                <input
                  type="number"
                  min={1}
                  max={90}
                  step={1}
                  required
                  className={`${fieldClass} !w-24`}
                  value={r.percentBp / 100}
                  onChange={(e) => set(i, { percentBp: Math.round(Number(e.target.value) * 100) })}
                />
              </label>
              <label>
                {t('scope')}
                <select
                  className={fieldClass}
                  value={r.categoryId ?? ''}
                  onChange={(e) =>
                    set(i, { categoryId: e.target.value === '' ? null : Number(e.target.value) })
                  }
                >
                  <option value="">{t('all')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{t('days')}</span>
              {Array.from({ length: 7 }, (_, d) => (
                <label key={d} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={(r.weekdays & (1 << d)) !== 0}
                    onChange={(e) =>
                      set(i, {
                        weekdays: e.target.checked ? r.weekdays | (1 << d) : r.weekdays & ~(1 << d),
                      })
                    }
                  />
                  {dayName(d)}
                </label>
              ))}
              <button
                type="button"
                className="ml-auto underline"
                onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}
              >
                {t('remove')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        {rules.length < MAX_RULES ? (
          <button
            type="button"
            className="underline"
            onClick={() =>
              setRules((rs) => [
                ...rs,
                {
                  name: t('defaultName'),
                  weekdays: 0b0011111,
                  start: '17:00',
                  end: '19:00',
                  percentBp: 2000,
                  categoryId: null,
                },
              ])
            }
          >
            {t('add')}
          </button>
        ) : null}
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('save')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
