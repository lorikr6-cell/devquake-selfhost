'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LOCALE_TAGS, useLocale, useT } from '@devquake/ui';
import { formatDayShort } from '../lib/dates';
import type { Reservation } from '../lib/reservations-data';
import { call, errorText, primaryButton } from './client';
import { navButton } from '../lib/ui-classes';
import { Status } from './status';

/**
 * Booking requests from the public page, from today on: the venue accepts (it becomes a booking) or
 * declines each one. The guest sees the answer on their own booking page.
 */
/** What to tell the staff about the guest's email after they answered a request ('' when nothing). */
export function mailOutcomeText(t: (key: string) => string, mail: string | undefined): string {
  if (mail === 'sent') return t('mailSent');
  if (mail === 'no-email') return t('mailNone');
  if (mail === 'rate-limited') return t('mailLimit');
  if (mail === 'failed') return t('mailFailed');
  return '';
}

export function BookingRequests({ requests }: { requests: Reservation[] }) {
  const t = useT('reservations');
  const locale = useLocale();
  const router = useRouter();
  const [list, setList] = useState(requests);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  if (list.length === 0 && !message) return null;

  async function answer(r: Reservation, status: 'booked' | 'declined') {
    setBusy(true);
    setMessage(null);
    try {
      const done = await call<{ mail?: string } | undefined>(
        `/api/floor/reservations/${r.id}`,
        'PUT',
        { status },
        t('failed'),
      );
      setList((l) => l.filter((x) => x.id !== r.id));
      // What happened to the guest's email, so the staff know whether to call them.
      const mail = done?.mail;
      const mailText = mailOutcomeText(t, mail);
      setMessage({
        text: `${status === 'booked' ? t('requestAccepted') : t('requestDeclined')} ${mailText}`.trim(),
        ok: mail !== 'failed' && mail !== 'rate-limited' && mail !== 'no-email',
      });
      // The day's list shows the accepted booking.
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-quake p-4 print:hidden">
      <h2 className="font-display text-xl font-semibold">
        {t('requestsTitle', { count: list.length })}
      </h2>
      <p className="text-sm opacity-70">{t('requestsHint')}</p>
      <Status message={message} />
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium">
                {formatDayShort(r.day, LOCALE_TAGS[locale])} · {r.time}
              </span>{' '}
              · {r.guestName} · {t('people', { count: r.partySize })}
              {r.phone ? (
                <>
                  {' '}
                  · <a href={`tel:${r.phone}`}>{r.phone}</a>
                </>
              ) : null}
              {r.note ? ` · “${r.note}”` : ''}
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                className={primaryButton}
                disabled={busy}
                onClick={() => void answer(r, 'booked')}
              >
                {t('accept')}
              </button>
              <button
                type="button"
                className={navButton}
                disabled={busy}
                onClick={() => void answer(r, 'declined')}
              >
                {t('decline')}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
