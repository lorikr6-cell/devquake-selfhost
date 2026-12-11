import type { PluginContext, PluginDatabase } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, localizePath } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import { answerEmail, type MailTexts } from './booking-mail';

type Db = Omit<PluginDatabase, 'transaction'>;

// The guest's email with the venue's answer (migration 0023): the address is kept only until that answer
// is sent, then emptied (and deleted with the booking 30 days after its day at the latest).

export async function mailTextsOf(db: Db, venueId: number): Promise<MailTexts> {
  const [r] = await db.query<{ a: string | null; d: string | null }>(
    'SELECT booking_accept_text AS a, booking_decline_text AS d FROM venues WHERE id = ?',
    [venueId],
  );
  return { accept: r?.a ?? null, decline: r?.d ?? null };
}

export async function setMailTexts(db: Db, venueId: number, texts: MailTexts) {
  await db.execute(
    'UPDATE venues SET booking_accept_text = ?, booking_decline_text = ? WHERE id = ?',
    [texts.accept, texts.decline, venueId],
  );
}

interface Target {
  status: string;
  email: string | null;
  locale: string | null;
  guest_name: string;
  day: string;
  time: string;
  party_size: number;
  public_code: string | null;
}

/** The booking as it is before the venue answers: its status, the guest's address and language. */
export async function answerTarget(db: Db, venueId: number, id: number) {
  const [r] = await db.query<Target>(
    `SELECT status, email, locale, guest_name, DATE_FORMAT(day, '%Y-%m-%d') AS day,
            TIME_FORMAT(at_time, '%H:%i') AS time, party_size, public_code
       FROM reservations WHERE id = ? AND venue_id = ? AND source = 'online'`,
    [id, venueId],
  );
  return r ?? null;
}

/**
 * Emails the guest the venue's answer to their request, once, when the booking was `requested`. The booking's
 * status has already been changed; a failed email never undoes it (the guest also sees the answer on their
 * booking page). The address is emptied once the email is sent.
 */
export async function sendAnswer(
  db: Db,
  ctx: PluginContext,
  venue: { id: number; name: string },
  id: number,
  before: NonNullable<Awaited<ReturnType<typeof answerTarget>>>,
  kind: 'accepted' | 'declined',
): Promise<MailOutcome> {
  if (before.status !== 'requested' || !ctx.guestMail) return 'none';
  if (!before.email) return 'no-email';
  const locale = localeOf({ locale: before.locale ?? undefined });
  const t = translator(locale, 'booking');
  const texts = await mailTextsOf(db, venue.id);
  const day = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${before.day}T00:00:00Z`));
  const content = answerEmail(
    kind,
    t,
    {
      name: before.guest_name,
      day,
      time: before.time,
      party: t('people', { count: before.party_size }),
      venue: venue.name,
    },
    kind === 'accepted' ? texts.accept : texts.decline,
  );
  const result = await ctx.guestMail
    .send({
      to: before.email,
      locale,
      content,
      key: `booking:${id}:${kind}`,
      link: before.public_code
        ? {
            label: t('mailLink'),
            url: `${ctx.baseUrl}${localizePath(`/r/${before.public_code}`, locale)}`,
          }
        : undefined,
    })
    .catch(() => null);
  if (result?.ok) {
    await db.execute('UPDATE reservations SET email = NULL, locale = NULL WHERE id = ?', [id]);
    return 'sent';
  }
  // The staff are told, so they can call the guest; the address stays until the booking is removed.
  console.error('[venue] the guest email was not sent:', result?.error ?? 'error');
  return result?.error === 'rate-limited' ? 'rate-limited' : 'failed';
}

/** What happened to the guest's email: shown to the staff who answered. 'none': nothing to say. */
export type MailOutcome = 'sent' | 'no-email' | 'rate-limited' | 'failed' | 'none';
