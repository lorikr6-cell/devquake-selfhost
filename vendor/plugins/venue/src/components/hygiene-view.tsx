'use client';

import { PrintButton } from './print-button';
import { navButton } from '../lib/ui-classes';
import { useMemo, useState } from 'react';
import { Link, formatDateTime, useLocale, useT } from '@devquake/ui';
import {
  CHECKS_PER_DAY,
  DEFAULT_LIMITS,
  POINT_KINDS,
  formatTemp,
  inRange,
  isTemp,
  parseTemp,
  todayStatus,
  type PointKind,
} from '../lib/haccp';
import type { Check, Point } from '../lib/haccp-data';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

interface Data {
  points: Point[];
  checks: Check[];
}

const limitsOf = (p: Point) =>
  isTemp(p.kind)
    ? { min: p.min ?? DEFAULT_LIMITS[p.kind].min, max: p.max ?? DEFAULT_LIMITS[p.kind].max }
    : null;

/** Temperatures, cleaning and deliveries of the day; the owner and managers also set the points up. */
export function HygieneView({
  day,
  today,
  initial,
  manager,
  timeZone,
}: {
  day: string;
  today: string;
  initial: Data;
  manager: boolean;
  timeZone: string;
}) {
  const t = useT('hygiene');
  const locale = useLocale();
  const [data, setData] = useState(initial);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const live = day === today;
  const status = todayStatus(data.points, data.checks);

  async function reload() {
    const res = await fetch(`/api/floor/hygiene?day=${day}`, { cache: 'no-store' }).catch(
      () => null,
    );
    if (res?.ok) setData((await res.json()) as Data);
  }

  async function act(fn: () => Promise<unknown>, ok?: string): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      await reload();
      if (ok) setMessage({ text: ok, ok: true });
      return true;
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const query = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      query
        ? data.checks.filter((c) =>
            [c.name, c.note ?? '', c.by, t(`kind.${c.kind}`)].some((v) =>
              v.toLowerCase().includes(query),
            ),
          )
        : data.checks,
    [data.checks, query, t],
  );

  return (
    <div className="space-y-8">
      <form method="get" className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm font-medium">
          {t('day')}
          <input type="date" name="day" defaultValue={day} max={today} className={fieldClass} />
        </label>
        <button type="submit" className="rounded-md border border-ink/20 px-3 py-2 text-sm">
          {t('show')}
        </button>
        {!live ? (
          <Link href="/hygiene" className={navButton}>
            {t('today')}
          </Link>
        ) : null}
        {manager ? <PrintButton href="/hygiene/print" label={t('inspector')} /> : null}
      </form>
      {!live ? <p className="text-sm text-ink/70 dark:text-paper/70">{t('pastDay')}</p> : null}
      <Status message={message} />

      <section className="space-y-3">
        <h2 className="font-semibold">{t('points')}</h2>
        {data.points.length ? (
          <ul className="space-y-3">
            {data.points.map((p) => {
              const s = status.find((x) => x.pointId === p.id)!;
              return (
                <PointRow
                  key={p.id}
                  point={p}
                  done={s.done}
                  due={s.due}
                  alert={s.alert}
                  live={live}
                  busy={busy}
                  manager={manager}
                  onRecord={(body) =>
                    act(
                      () =>
                        call('/api/floor/hygiene', 'POST', { pointId: p.id, ...body }, t('failed')),
                      t('recorded'),
                    )
                  }
                  onRemove={() =>
                    void act(
                      () =>
                        call(`/api/floor/hygiene/points/${p.id}`, 'DELETE', undefined, t('failed')),
                      t('removed'),
                    )
                  }
                />
              );
            })}
          </ul>
        ) : (
          <div className="space-y-2">
            <p className="text-ink/70 dark:text-paper/70">{t('noPoints')}</p>
            {manager ? (
              <button
                type="button"
                disabled={busy}
                className={primaryButton}
                onClick={() =>
                  void act(() =>
                    call('/api/floor/hygiene/points', 'POST', { preset: true }, t('failed')),
                  )
                }
              >
                {t('presetButton')}
              </button>
            ) : null}
          </div>
        )}
      </section>

      {live ? (
        <DeliveryForm
          busy={busy}
          onRecord={(body) =>
            act(() => call('/api/floor/hygiene', 'POST', body, t('failed')), t('recorded'))
          }
        />
      ) : null}

      {manager ? (
        <AddPoint
          busy={busy}
          onAdd={(body) =>
            act(() => call('/api/floor/hygiene/points', 'POST', body, t('failed')), t('pointAdded'))
          }
        />
      ) : null}

      <section className="space-y-3">
        <h2 className="font-semibold">{t('log')}</h2>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search')}
          aria-label={t('search')}
          className={`${fieldClass} mt-0 max-w-xs`}
        />
        {shown.length ? (
          <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 text-sm dark:divide-paper/10 dark:border-paper/10">
            {shown.map((c) => (
              <li key={c.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 p-3">
                <span className="tabular-nums">
                  {formatDateTime(c.at, timeZone, 'time', locale)}
                </span>
                <span className="font-medium">
                  {t(`kind.${c.kind}`)}: {c.name}
                </span>
                {c.valueTenths !== null ? (
                  <span className="tabular-nums">{formatTemp(c.valueTenths)} °C</span>
                ) : null}
                <span
                  className={
                    c.ok ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
                  }
                >
                  {c.ok ? `✓ ${t('inOrder')}` : `⚠ ${t('notInOrder')}`}
                </span>
                {c.note ? <span className="italic">“{c.note}”</span> : null}
                <span className="ml-auto text-ink/60 dark:text-paper/60">{c.by}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{q ? t('noMatch') : t('noChecks')}</p>
        )}
      </section>

      <p className="text-sm print:hidden">
        <Link href="/floor" className={navButton}>
          ← {t('backToFloor')}
        </Link>
      </p>
    </div>
  );
}

function PointRow({
  point,
  done,
  due,
  alert,
  live,
  busy,
  manager,
  onRecord,
  onRemove,
}: {
  point: Point;
  done: number;
  due: number;
  alert: boolean;
  live: boolean;
  busy: boolean;
  manager: boolean;
  onRecord: (body: { value?: string; note?: string }) => Promise<boolean>;
  onRemove: () => void;
}) {
  const t = useT('hygiene');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const limits = limitsOf(point);
  const parsed = parseTemp(value);
  const out = limits !== null && parsed !== null && !inRange(parsed, limits);
  const complete = done >= due;
  return (
    <li className="space-y-2 rounded-lg border border-ink/10 p-3 dark:border-paper/10">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-medium">{point.name}</span>
        <span className="text-sm text-ink/60 dark:text-paper/60">
          {t(`kind.${point.kind}`)}
          {limits ? ` · ${formatTemp(limits.min)} … ${formatTemp(limits.max)} °C` : ''}
        </span>
        <span
          className={`ml-auto text-sm ${alert ? 'text-red-700 dark:text-red-400' : complete ? 'text-green-700 dark:text-green-400' : 'text-amber-700 dark:text-amber-400'}`}
        >
          {alert ? `⚠ ${t('alert')} · ` : complete ? '✓ ' : ''}
          {t('progress', { done, due: isTemp(point.kind) ? CHECKS_PER_DAY : 1 })}
        </span>
      </p>
      {live ? (
        isTemp(point.kind) ? (
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm font-medium">
              {t('temperature')}
              <input
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1 block w-28 rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
              />
            </label>
            {out ? (
              <label className="min-w-0 flex-1 text-sm font-medium text-red-700 dark:text-red-400">
                {t('action')}
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={200}
                  className={fieldClass}
                />
              </label>
            ) : null}
            <button
              type="button"
              disabled={busy || parsed === null || (out && note.trim().length < 3)}
              className={primaryButton}
              onClick={async () => {
                if (await onRecord({ value, note })) {
                  setValue('');
                  setNote('');
                }
              }}
            >
              {t('record')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            className={primaryButton}
            onClick={() => void onRecord({})}
          >
            {t('markDone')}
          </button>
        )
      ) : null}
      {manager ? (
        <button
          type="button"
          disabled={busy}
          className="text-sm text-red-700 underline dark:text-red-400"
          onClick={onRemove}
        >
          {t('removePoint')}
        </button>
      ) : null}
    </li>
  );
}

function DeliveryForm({
  busy,
  onRecord,
}: {
  busy: boolean;
  onRecord: (body: {
    supplier: string;
    value?: string;
    accepted: boolean;
    note: string;
  }) => Promise<boolean>;
}) {
  const t = useT('hygiene');
  const [supplier, setSupplier] = useState('');
  const [value, setValue] = useState('');
  const [accepted, setAccepted] = useState(true);
  const [note, setNote] = useState('');
  return (
    <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('delivery')}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium sm:col-span-2">
          {t('supplier')}
          <input
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            maxLength={80}
            className={fieldClass}
          />
        </label>
        <label className="text-sm font-medium">
          {t('deliveryTemp')}
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={fieldClass}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="radio" checked={accepted} onChange={() => setAccepted(true)} />
          {t('accepted')}
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" checked={!accepted} onChange={() => setAccepted(false)} />
          {t('refused')}
        </label>
      </div>
      {!accepted ? (
        <label className="block text-sm font-medium">
          {t('reason')}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            className={fieldClass}
          />
        </label>
      ) : null}
      <button
        type="button"
        disabled={busy || !supplier.trim() || (!accepted && note.trim().length < 3)}
        className={primaryButton}
        onClick={async () => {
          if (await onRecord({ supplier, value: value || undefined, accepted, note })) {
            setSupplier('');
            setValue('');
            setNote('');
            setAccepted(true);
          }
        }}
      >
        {t('recordDelivery')}
      </button>
    </section>
  );
}

function AddPoint({
  busy,
  onAdd,
}: {
  busy: boolean;
  onAdd: (body: { kind: PointKind; name: string; min?: string; max?: string }) => Promise<boolean>;
}) {
  const t = useT('hygiene');
  const [kind, setKind] = useState<PointKind>('fridge');
  const [name, setName] = useState('');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  return (
    <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10 print:hidden">
      <h2 className="font-semibold">{t('addPoint')}</h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="text-sm font-medium">
          {t('pointKind')}
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as PointKind)}
            className={fieldClass}
          >
            {POINT_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`kind.${k}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium sm:col-span-3">
          {t('pointName')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            className={fieldClass}
          />
        </label>
        {isTemp(kind) ? (
          <>
            <label className="text-sm font-medium">
              {t('limitMin')}
              <input
                inputMode="decimal"
                value={min}
                onChange={(e) => setMin(e.target.value)}
                placeholder={formatTemp(DEFAULT_LIMITS[kind].min)}
                className={fieldClass}
              />
            </label>
            <label className="text-sm font-medium">
              {t('limitMax')}
              <input
                inputMode="decimal"
                value={max}
                onChange={(e) => setMax(e.target.value)}
                placeholder={formatTemp(DEFAULT_LIMITS[kind].max)}
                className={fieldClass}
              />
            </label>
          </>
        ) : null}
      </div>
      <button
        type="button"
        disabled={busy || !name.trim()}
        className={primaryButton}
        onClick={async () => {
          if (await onAdd({ kind, name, min: min || undefined, max: max || undefined })) {
            setName('');
            setMin('');
            setMax('');
          }
        }}
      >
        {t('add')}
      </button>
    </section>
  );
}
