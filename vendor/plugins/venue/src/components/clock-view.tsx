'use client';

import { navButton } from '../lib/ui-classes';
import { useState } from 'react';
import { Link, formatDateTime, useLocale, useT } from '@devquake/ui';
import { formatHours, entryMinutes, shiftMonth, type ClockEntry } from '../lib/clock';
import type { Hours } from '../lib/clock-data';
import { call, dangerLink, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

interface ClockState {
  me: ClockEntry | null;
  onShift: ClockEntry[];
}

const secondary = 'rounded-md border border-ink/20 px-3 py-1.5 text-sm dark:border-paper/20';

/** A UTC instant as the value of a datetime-local input in the venue's time zone. */
function localInput(iso: string | null, timeZone: string): string {
  if (!iso) return '';
  const text = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
  return text.replace(' ', 'T');
}

export function ClockView({
  month,
  thisMonth,
  initialHours,
  initialClock,
  canClock,
  manager,
  timeZone,
}: {
  month: string;
  thisMonth: string;
  initialHours: Hours;
  initialClock: ClockState;
  canClock: boolean;
  manager: boolean;
  timeZone: string;
}) {
  const t = useT('clock');
  const locale = useLocale();
  const [hours, setHours] = useState(initialHours);
  const [clock, setClock] = useState(initialClock);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);

  const when = (v: string | null) => formatDateTime(v, timeZone, 'datetime', locale);
  const time = (v: string | null) => formatDateTime(v, timeZone, 'time', locale);

  async function act<T>(fn: () => Promise<T>, ok: string, after: (r: T) => void): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      after(await fn());
      setMessage({ text: ok, ok: true });
      return true;
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const clockAction = (action: 'in' | 'out') =>
    act(
      () => call<ClockState>('/api/floor/clock', 'POST', { action }, t('failed')),
      action === 'in' ? t('clockedIn') : t('clockedOut'),
      (next) => {
        setClock(next);
        // The month's list changes too: fetch it again.
        void fetch(`/api/floor/hours?month=${month}`)
          .then((r) => (r.ok ? (r.json() as Promise<Hours>) : null))
          .then((h) => h && setHours(h));
      },
    );

  const query = q.trim().toLowerCase();
  const entries = hours.entries
    .filter((e) => !query || `${e.name} ${e.note ?? ''} ${e.day}`.toLowerCase().includes(query))
    .slice()
    .reverse();
  const mine = clock.me;
  const hasPlan = Object.values(hours.planned).some((m) => m > 0);

  return (
    <div className="space-y-6">
      <p className="text-ink/70 dark:text-paper/70">{t('intro')}</p>
      <Status message={message} />

      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        {canClock ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-medium">
              {mine ? t('onShiftSince', { time: when(mine.clockIn) }) : t('notOnShift')}
            </p>
            <button
              type="button"
              className={primaryButton}
              disabled={busy}
              onClick={() => void clockAction(mine ? 'out' : 'in')}
            >
              {mine ? t('clockOut') : t('clockIn')}
            </button>
          </div>
        ) : (
          <p className="text-sm opacity-70">{t('ownerCannot')}</p>
        )}
        <div>
          <h2 className="text-sm font-semibold">{t('nowOnShift')}</h2>
          {clock.onShift.length === 0 ? (
            <p className="text-sm opacity-70">{t('nobodyOnShift')}</p>
          ) : (
            <ul className="text-sm">
              {clock.onShift.map((e) => (
                <li key={e.id}>
                  {e.name} · {t('since', { time: time(e.clockIn) })}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-semibold">
            {manager ? t('hoursTitle') : t('myHours')}
          </h2>
          <Link href={`/clock?month=${shiftMonth(month, -1)}`} className={navButton}>
            ← {t('prev')}
          </Link>
          <span className="font-medium tabular-nums">{month}</span>
          {month < thisMonth ? (
            <Link href={`/clock?month=${shiftMonth(month, 1)}`} className={navButton}>
              {t('next')} →
            </Link>
          ) : null}
          {manager ? (
            <a className={navButton} href={`/api/floor/hours-csv?month=${month}`}>
              {t('exportCsv')}
            </a>
          ) : null}
        </div>

        {hours.totals.length === 0 ? (
          <p className="text-sm opacity-70">{t('noEntries')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left opacity-70">
                <th className="py-1 font-medium">{t('person')}</th>
                <th className="py-1 text-right font-medium">{t('days')}</th>
                <th className="py-1 text-right font-medium">{t('hours')}</th>
                {hasPlan ? <th className="py-1 text-right font-medium">{t('planned')}</th> : null}
              </tr>
            </thead>
            <tbody>
              {hours.totals.map((p) => (
                <tr key={p.key} className="border-t border-ink/10 dark:border-paper/10">
                  <td className="py-1.5">
                    {p.name}
                    {p.open ? (
                      <span className="ml-2 text-xs opacity-70">{t('openNow')}</span>
                    ) : null}
                    {p.toFix ? (
                      <span className="ml-2 text-xs text-red-700 dark:text-red-400">
                        {t('toFixCount', { count: p.toFix })}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{p.days}</td>
                  <td className="py-1.5 text-right font-medium tabular-nums">
                    {formatHours(p.minutes)}
                  </td>
                  {hasPlan ? (
                    <td className="py-1.5 text-right tabular-nums opacity-70">
                      {formatHours(hours.planned[p.key] ?? 0)}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
            className={`${fieldClass} mt-0 max-w-xs`}
          />
          {manager ? (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => setEditing('new')}
            >
              {t('addShift')}
            </button>
          ) : null}
        </div>

        {manager && editing === 'new' ? (
          <ShiftForm
            staff={hours.staff}
            timeZone={timeZone}
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(body) =>
              act(
                () => call<Hours>('/api/floor/hours', 'POST', body, t('failed')),
                t('added'),
                (h) => {
                  setHours(h);
                  setEditing(null);
                },
              )
            }
          />
        ) : null}

        <ul className="space-y-2">
          {entries.map((e) =>
            editing === e.id ? (
              <li key={e.id}>
                <ShiftForm
                  entry={e}
                  staff={hours.staff}
                  timeZone={timeZone}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={(body) =>
                    act(
                      () =>
                        call<Hours>(
                          `/api/floor/hours/${e.id}`,
                          'PUT',
                          { ...body, month },
                          t('failed'),
                        ),
                      t('saved'),
                      (h) => {
                        setHours(h);
                        setEditing(null);
                      },
                    )
                  }
                />
              </li>
            ) : (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 p-3 text-sm dark:border-paper/10"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {manager ? `${e.name} · ` : ''}
                    {when(e.clockIn)} → {e.clockOut ? when(e.clockOut) : t('openNow')}
                  </p>
                  <p className="text-xs opacity-70">
                    {e.clockOut && !e.autoClosed
                      ? `${formatHours(entryMinutes(e))} ${t('hoursUnit')}`
                      : ''}
                    {e.autoClosed ? (
                      <span className="text-red-700 dark:text-red-400">{t('toFix')}</span>
                    ) : null}
                    {e.editedBy ? ` · ${t('editedBy', { name: e.editedBy })}` : ''}
                    {e.note ? ` · ${e.note}` : ''}
                  </p>
                </div>
                {manager ? (
                  <div className="flex items-center gap-3">
                    <button type="button" className={secondary} onClick={() => setEditing(e.id)}>
                      {t('edit')}
                    </button>
                    <button
                      type="button"
                      className={dangerLink}
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(t('confirmRemove', { name: e.name, day: e.day })))
                          void act(
                            () =>
                              call<Hours>(
                                `/api/floor/hours/${e.id}?month=${month}`,
                                'DELETE',
                                undefined,
                                t('failed'),
                              ),
                            t('removed'),
                            setHours,
                          );
                      }}
                    >
                      {t('remove')}
                    </button>
                  </div>
                ) : null}
              </li>
            ),
          )}
        </ul>
      </section>
    </div>
  );
}

function ShiftForm({
  entry,
  staff,
  timeZone,
  busy,
  onCancel,
  onSubmit,
}: {
  entry?: ClockEntry;
  staff: { id: number; name: string }[];
  timeZone: string;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const t = useT('clock');
  const [staffId, setStaffId] = useState(String(entry?.staffId ?? staff[0]?.id ?? ''));
  const [from, setFrom] = useState(localInput(entry?.clockIn ?? null, timeZone));
  const [to, setTo] = useState(localInput(entry?.clockOut ?? null, timeZone));
  const [note, setNote] = useState(entry?.note ?? '');
  return (
    <form
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit({ staffId: Number(staffId), in: from, out: to, note });
      }}
    >
      {entry ? (
        <p className="font-medium">{entry.name}</p>
      ) : (
        <label className="block text-sm">
          {t('staff')}
          <select
            className={fieldClass}
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t('start')}
          <input
            type="datetime-local"
            className={fieldClass}
            required
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          {t('end')}
          <input
            type="datetime-local"
            className={fieldClass}
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>
      <label className="block text-sm">
        {t('note')}
        <input
          className={fieldClass}
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="flex gap-3">
        <button type="submit" className={primaryButton} disabled={busy || (!entry && !staffId)}>
          {t('save')}
        </button>
        <button type="button" className={secondary} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
