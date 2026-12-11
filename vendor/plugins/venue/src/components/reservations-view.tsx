'use client';

import { PrintButton } from './print-button';
import { navButton } from '../lib/ui-classes';
import { useMemo, useState } from 'react';
import { Link, useT } from '@devquake/ui';
import type { Reservation } from '../lib/reservations-data';
import type { ReservationStatus } from '../lib/reservations';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';
import { mailOutcomeText } from './booking-requests';

interface Table {
  id: number;
  name: string;
  seats: number;
  code: string;
}

const STATUS_STYLE: Record<ReservationStatus, string> = {
  requested: 'text-quake',
  declined: 'text-ink/50 line-through dark:text-paper/50',
  booked: '',
  seated: 'text-green-700 dark:text-green-400',
  cancelled: 'text-ink/50 line-through dark:text-paper/50',
  no_show: 'text-red-700 dark:text-red-400',
  done: 'text-ink/50 dark:text-paper/50',
};

/** The day's bookings with a search bar, a form to add or change one, and the guests' arrival. */
export function ReservationsView({
  day,
  today,
  initial,
  tables,
}: {
  day: string;
  today: string;
  initial: Reservation[];
  tables: Table[];
}) {
  const t = useT('reservations');
  const [list, setList] = useState(initial);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [time, setTime] = useState('19:00');
  const [party, setParty] = useState('2');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [tableId, setTableId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const query = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      query
        ? list.filter((r) =>
            [r.guestName, r.phone ?? '', r.note ?? '', r.tableName ?? '', r.time].some((v) =>
              v.toLowerCase().includes(query),
            ),
          )
        : list,
    [list, query],
  );
  const active = list.filter((r) => r.status === 'booked' || r.status === 'seated');
  const guests = active.reduce((a, r) => a + r.partySize, 0);

  async function reload() {
    const res = await fetch(`/api/floor/reservations?day=${day}`, { cache: 'no-store' }).catch(
      () => null,
    );
    if (res?.ok) setList(((await res.json()) as { reservations: Reservation[] }).reservations);
  }

  function reset() {
    setEditing(null);
    setName('');
    setPhone('');
    setNote('');
    setTableId('');
    setParty('2');
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const body = {
      day,
      time,
      partySize: Number(party),
      guestName: name,
      phone,
      note,
      tableId: tableId ? Number(tableId) : null,
    };
    try {
      if (editing === null) await call(`/api/floor/reservations`, 'POST', body, t('failed'));
      else await call(`/api/floor/reservations/${editing}`, 'PUT', body, t('failed'));
      reset();
      await reload();
      setMessage({ text: t('saved'), ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function act(id: number, fn: () => Promise<unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const done = (await fn()) as { mail?: string } | undefined;
      await reload();
      const text = mailOutcomeText(t, done?.mail);
      if (text) setMessage({ text, ok: done?.mail === 'sent' });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  function edit(r: Reservation) {
    setEditing(r.id);
    setTime(r.time);
    setParty(String(r.partySize));
    setName(r.guestName);
    setPhone(r.phone ?? '');
    setNote(r.note ?? '');
    setTableId(r.tableId ? String(r.tableId) : '');
  }

  return (
    <div className="space-y-6">
      <form method="get" className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm font-medium">
          {t('day')}
          <input type="date" name="day" defaultValue={day} className={fieldClass} />
        </label>
        <button type="submit" className="rounded-md border border-ink/20 px-3 py-2 text-sm">
          {t('show')}
        </button>
        {day !== today ? (
          <Link href="/reservations" className={navButton}>
            {t('today')}
          </Link>
        ) : null}
      </form>

      <p className="text-sm text-ink/70 dark:text-paper/70">
        {t('summary', { bookings: active.length, guests })}
      </p>

      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10 print:hidden">
        <h2 className="font-semibold">{editing === null ? t('add') : t('change')}</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="text-sm font-medium">
            {t('time')}
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-medium">
            {t('party')}
            <input
              type="number"
              min={1}
              max={50}
              value={party}
              onChange={(e) => setParty(e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            {t('name')}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-medium">
            {t('phone')}
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={40}
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-medium">
            {t('table')}
            <select
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              className={fieldClass}
            >
              <option value="">{t('noTable')}</option>
              {tables.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} ({x.seats})
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            {t('note')}
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              className={fieldClass}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy || !name.trim()}
            className={primaryButton}
            onClick={() => void save()}
          >
            {editing === null ? t('book') : t('saveChange')}
          </button>
          {editing !== null ? (
            <button type="button" className="text-sm underline" onClick={reset}>
              {t('cancelEdit')}
            </button>
          ) : null}
          <Status message={message} />
        </div>
      </section>

      <section className="space-y-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search')}
          aria-label={t('search')}
          className={`${fieldClass} mt-0 max-w-xs print:hidden`}
        />
        {shown.length ? (
          <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 dark:divide-paper/10 dark:border-paper/10">
            {shown.map((r) => (
              <li key={r.id} className="space-y-2 p-3">
                <p className={`flex flex-wrap items-baseline gap-x-3 ${STATUS_STYLE[r.status]}`}>
                  <span className="font-semibold tabular-nums">{r.time}</span>
                  <span className="font-medium">{r.guestName}</span>
                  <span className="text-sm">{t('people', { count: r.partySize })}</span>
                  {r.tableName ? (
                    <span className="text-sm">
                      {tables.find((x) => x.id === r.tableId) ? (
                        <Link href={`/t/${tables.find((x) => x.id === r.tableId)!.code}`}>
                          <u>{r.tableName}</u>
                        </Link>
                      ) : (
                        r.tableName
                      )}
                    </span>
                  ) : null}
                  {r.status !== 'booked' ? (
                    <span className="text-sm">· {t(`status.${r.status}`)}</span>
                  ) : null}
                </p>
                {r.phone || r.note ? (
                  <p className="text-sm text-ink/70 dark:text-paper/70">
                    {r.phone ? <a href={`tel:${r.phone}`}>{r.phone}</a> : null}
                    {r.phone && r.note ? ' · ' : ''}
                    {r.note}
                  </p>
                ) : null}
                <p className="flex flex-wrap gap-3 text-sm print:hidden">
                  {(['seated', 'no_show', 'cancelled'] as const).map((s) =>
                    r.status === s ? null : (
                      <button
                        key={s}
                        type="button"
                        disabled={busy}
                        className="underline"
                        onClick={() =>
                          void act(r.id, () =>
                            call(
                              `/api/floor/reservations/${r.id}`,
                              'PUT',
                              { status: s },
                              t('failed'),
                            ),
                          )
                        }
                      >
                        {t(`mark.${s}`)}
                      </button>
                    ),
                  )}
                  {r.status !== 'booked' ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="underline"
                      onClick={() =>
                        void act(r.id, () =>
                          call(
                            `/api/floor/reservations/${r.id}`,
                            'PUT',
                            { status: 'booked' },
                            t('failed'),
                          ),
                        )
                      }
                    >
                      {t('mark.booked')}
                    </button>
                  ) : null}
                  <button type="button" className="underline" onClick={() => edit(r)}>
                    {t('edit')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="text-red-700 underline dark:text-red-400"
                    onClick={() =>
                      void act(r.id, () =>
                        call(`/api/floor/reservations/${r.id}`, 'DELETE', undefined, t('failed')),
                      )
                    }
                  >
                    {t('delete')}
                  </button>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{q ? t('noMatch') : t('none')}</p>
        )}
        <p className="flex flex-wrap gap-4 text-sm print:hidden">
          <PrintButton label={t('print')} />
          <Link href="/floor" className={navButton}>
            ← {t('backToFloor')}
          </Link>
        </p>
      </section>
    </div>
  );
}
