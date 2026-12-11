'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { localizePath, useLocale, useT } from '@devquake/ui';
import { addDays } from '../lib/dates';
import { call, errorText, fieldClass, primaryButton } from './client';

/**
 * The guest's booking request on the public page: a day, a time, how many people, a name and a phone
 * number the venue can call. The venue accepts or declines it; the guest gets a link to follow it.
 * The `website` field is a trap for bots: people never see it.
 */
export function BookingForm({
  slug,
  today,
  maxParty,
  daysAhead,
  noticeHours,
  askEmail,
}: {
  slug: string;
  today: string;
  maxParty: number;
  daysAhead: number;
  noticeHours: number;
  /** The venue's answer goes by email: the guest gives an address. */
  askEmail: boolean;
}) {
  const t = useT('booking');
  const router = useRouter();
  const locale = useLocale();
  const [day, setDay] = useState(addDays(today, 1));
  const [time, setTime] = useState('');
  const [times, setTimes] = useState<string[] | null>(null);
  const [closedDay, setClosedDay] = useState(false);
  const [timesError, setTimesError] = useState(false);
  const [party, setParty] = useState('2');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The times offered are the ones the venue is open and has a free table for: asked again whenever the
  // day or the number of guests changes (no personal data is sent).
  useEffect(() => {
    const ctl = new AbortController();
    setTimes(null);
    setTime('');
    setTimesError(false);
    fetch(`/api/book/${slug}?day=${encodeURIComponent(day)}&party=${encodeURIComponent(party)}`, {
      signal: ctl.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('times'))))
      .then((d: { times: string[]; closed: boolean }) => {
        setTimes(d.times);
        setClosedDay(d.closed);
      })
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === 'AbortError')) setTimesError(true);
      });
    return () => ctl.abort();
  }, [slug, day, party]);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const { code } = await call<{ code: string }>(
            `/api/book/${slug}`,
            'POST',
            { day, time, partySize: Number(party), guestName: name, phone, email, note, website },
            t('failed'),
          );
          router.push(localizePath(`/r/${code}`, locale));
        } catch (err) {
          setError(errorText(err, t('failed')));
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          {t('day')}
          <input
            type="date"
            required
            className={fieldClass}
            value={day}
            min={today}
            max={addDays(today, daysAhead)}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          {t('party')}
          <select className={fieldClass} value={party} onChange={(e) => setParty(e.target.value)}>
            {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="text-sm">
        <legend>{t('pickTime')}</legend>
        {timesError ? (
          <p role="alert" className="mt-1 text-red-700 dark:text-red-400">
            {t('timesFailed')}
          </p>
        ) : times === null ? (
          <p className="mt-1 opacity-70">…</p>
        ) : times.length === 0 ? (
          <p className="mt-1 opacity-80">
            {closedDay ? t('closedDay') : t('noTimes', { count: party })}
          </p>
        ) : (
          <div className="mt-1 flex flex-wrap gap-2">
            {times.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={time === s}
                onClick={() => setTime(s)}
                className={`rounded-md border px-3 py-1.5 ${
                  time === s
                    ? 'border-quake bg-quake text-white'
                    : 'border-ink/20 dark:border-paper/20'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </fieldset>
      <label className="block text-sm">
        {t('name')}
        <input
          className={fieldClass}
          required
          maxLength={80}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        {t('phone')}
        <input
          className={fieldClass}
          required
          type="tel"
          maxLength={40}
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <span className="text-xs opacity-70">{t('phoneHint')}</span>
      </label>
      {askEmail ? (
        <label className="block text-sm">
          {t('emailLabel')}
          <input
            className={fieldClass}
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <span className="text-xs opacity-70">{t('emailHint')}</span>
        </label>
      ) : null}
      <label className="block text-sm">
        {t('note')}
        <input
          className={fieldClass}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {/* A trap for bots: hidden from people and from assistive technology, never filled by them. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>
      <p className="text-xs opacity-70">{t('rules', { party: maxParty, hours: noticeHours })}</p>
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <button type="submit" className={primaryButton} disabled={busy || !time}>
        {t('send')}
      </button>
    </form>
  );
}
