'use client';

import { useState } from 'react';
import { LOCALE_TAGS, Link, useLocale, useT } from '@devquake/ui';
import { addDays, formatDayShort } from '../lib/dates';
import { endsNextDay, rangeLabel, type PlannedShift, type PlannedTotal } from '../lib/rota';
import { formatHours } from '../lib/clock';
import { navButton } from '../lib/ui-classes';
import { call, dangerLink, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

interface Rota {
  week: string;
  days: string[];
  shifts: PlannedShift[];
  totals: PlannedTotal[];
  staff: { id: number; name: string }[];
}

type Form = {
  id: number | null;
  day: string;
  staffId: string;
  start: string;
  end: string;
  note: string;
};

export function RotaView({
  thisWeek,
  initial,
  manager,
  myStaffId,
}: {
  thisWeek: string;
  initial: Rota;
  manager: boolean;
  myStaffId: number | null;
}) {
  const t = useT('rota');
  const locale = useLocale();
  const tag = LOCALE_TAGS[locale];
  const [rota, setRota] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [q, setQ] = useState('');
  const [form, setForm] = useState<Form | null>(null);

  async function act(fn: () => Promise<Rota>, ok: string): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      setRota(await fn());
      setMessage({ text: ok, ok: true });
      return true;
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const query = q.trim().toLowerCase();
  const shown = (day: string) =>
    rota.shifts.filter(
      (s) => s.day === day && (!query || `${s.name} ${s.note ?? ''}`.toLowerCase().includes(query)),
    );
  const prev = addDays(rota.week, -7);
  const next = addDays(rota.week, 7);

  return (
    <div className="space-y-6">
      <p className="text-ink/70 dark:text-paper/70">{t('intro')}</p>

      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/rota?week=${prev}`} className={navButton}>
          ← {t('prevWeek')}
        </Link>
        <span className="font-medium">
          {formatDayShort(rota.week, tag)} – {formatDayShort(rota.days[6]!, tag)}
        </span>
        <Link href={`/rota?week=${next}`} className={navButton}>
          {t('nextWeek')} →
        </Link>
        {rota.week !== thisWeek ? (
          <Link href="/rota" className={navButton}>
            {t('thisWeek')}
          </Link>
        ) : null}
        <Link href={`/clock`} className={navButton}>
          {t('toHours')}
        </Link>
        <Status message={message} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search')}
          aria-label={t('search')}
          className={`${fieldClass} mt-0 max-w-xs`}
        />
        {manager && rota.shifts.length === 0 ? (
          <button
            type="button"
            className={navButton}
            disabled={busy}
            onClick={() =>
              void act(
                () => call<Rota>('/api/floor/rota', 'POST', { copyWeek: rota.week }, t('failed')),
                t('copied'),
              )
            }
          >
            {t('copyLast')}
          </button>
        ) : null}
      </div>

      <ul className="space-y-3">
        {rota.days.map((day) => (
          <li key={day} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{formatDayShort(day, tag)}</h2>
              {manager ? (
                <button
                  type="button"
                  className={navButton}
                  disabled={busy}
                  onClick={() =>
                    setForm({
                      id: null,
                      day,
                      staffId: String(rota.staff[0]?.id ?? ''),
                      start: '08:00',
                      end: '16:00',
                      note: '',
                    })
                  }
                >
                  + {t('addShift')}
                </button>
              ) : null}
            </div>

            {form && form.id === null && form.day === day ? (
              <ShiftForm
                form={form}
                staff={rota.staff}
                busy={busy}
                onChange={setForm}
                onCancel={() => setForm(null)}
                onSubmit={async () => {
                  const ok = await act(
                    () =>
                      call<Rota>(
                        '/api/floor/rota',
                        'POST',
                        {
                          staffId: Number(form.staffId),
                          day: form.day,
                          start: form.start,
                          end: form.end,
                          note: form.note,
                        },
                        t('failed'),
                      ),
                    t('added'),
                  );
                  if (ok) setForm(null);
                }}
              />
            ) : null}

            <ul className="mt-2 space-y-1.5">
              {shown(day).map((s) =>
                form && form.id === s.id ? (
                  <li key={s.id}>
                    <ShiftForm
                      form={form}
                      staff={rota.staff}
                      busy={busy}
                      fixedName={s.name}
                      onChange={setForm}
                      onCancel={() => setForm(null)}
                      onSubmit={async () => {
                        const ok = await act(
                          () =>
                            call<Rota>(
                              `/api/floor/rota/${s.id}`,
                              'PUT',
                              { day: form.day, start: form.start, end: form.end, note: form.note },
                              t('failed'),
                            ),
                          t('saved'),
                        );
                        if (ok) setForm(null);
                      }}
                    />
                  </li>
                ) : (
                  <li
                    key={s.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${
                      myStaffId !== null && s.staffId === myStaffId
                        ? 'bg-quake/10'
                        : 'bg-ink/5 dark:bg-paper/10'
                    }`}
                  >
                    <span>
                      <span className="font-medium">{s.name}</span>
                      {myStaffId !== null && s.staffId === myStaffId ? ` (${t('you')})` : ''} ·{' '}
                      <span className="tabular-nums">{rangeLabel(s)}</span>
                      {endsNextDay(s) ? ` (${t('nextDay')})` : ''}
                      {s.note ? ` · ${s.note}` : ''}
                    </span>
                    {manager ? (
                      <span className="flex items-center gap-3">
                        <button
                          type="button"
                          className={navButton}
                          onClick={() =>
                            setForm({
                              id: s.id,
                              day: s.day,
                              staffId: String(s.staffId ?? ''),
                              start: s.start,
                              end: s.end,
                              note: s.note ?? '',
                            })
                          }
                        >
                          {t('edit')}
                        </button>
                        <button
                          type="button"
                          className={dangerLink}
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(t('confirmRemove', { name: s.name })))
                              void act(
                                () =>
                                  call<Rota>(
                                    `/api/floor/rota/${s.id}?week=${rota.week}`,
                                    'DELETE',
                                    undefined,
                                    t('failed'),
                                  ),
                                t('removed'),
                              );
                          }}
                        >
                          {t('remove')}
                        </button>
                      </span>
                    ) : null}
                  </li>
                ),
              )}
              {shown(day).length === 0 ? (
                <li className="text-sm opacity-60">{t('nobody')}</li>
              ) : null}
            </ul>
          </li>
        ))}
      </ul>

      {rota.totals.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold">{t('plannedTitle')}</h2>
          <table className="w-full text-sm">
            <tbody>
              {rota.totals.map((p) => (
                <tr key={p.key} className="border-t border-ink/10 dark:border-paper/10">
                  <td className="py-1.5">{p.name}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {p.shifts} × · <span className="font-medium">{formatHours(p.minutes)}</span>{' '}
                    {t('hoursUnit')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

function ShiftForm({
  form,
  staff,
  busy,
  fixedName,
  onChange,
  onCancel,
  onSubmit,
}: {
  form: Form;
  staff: { id: number; name: string }[];
  busy: boolean;
  fixedName?: string;
  onChange: (f: Form) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const t = useT('rota');
  return (
    <form
      className="mt-2 space-y-3 rounded-md border border-ink/10 p-3 dark:border-paper/10"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {fixedName ? (
        <p className="font-medium">{fixedName}</p>
      ) : (
        <label className="block text-sm">
          {t('staff')}
          <select
            className={fieldClass}
            value={form.staffId}
            onChange={(e) => onChange({ ...form, staffId: e.target.value })}
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          {t('day')}
          <input
            type="date"
            required
            className={fieldClass}
            value={form.day}
            onChange={(e) => onChange({ ...form, day: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          {t('start')}
          <input
            type="time"
            required
            className={fieldClass}
            value={form.start}
            onChange={(e) => onChange({ ...form, start: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          {t('end')}
          <input
            type="time"
            required
            className={fieldClass}
            value={form.end}
            onChange={(e) => onChange({ ...form, end: e.target.value })}
          />
        </label>
      </div>
      <p className="text-xs opacity-70">{t('overnightHint')}</p>
      <label className="block text-sm">
        {t('note')}
        <input
          className={fieldClass}
          maxLength={120}
          value={form.note}
          onChange={(e) => onChange({ ...form, note: e.target.value })}
        />
      </label>
      <div className="flex gap-3">
        <button
          type="submit"
          className={primaryButton}
          disabled={busy || (!fixedName && !form.staffId)}
        >
          {t('save')}
        </button>
        <button type="button" className={navButton} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
