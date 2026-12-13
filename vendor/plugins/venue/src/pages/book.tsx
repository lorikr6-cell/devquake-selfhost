import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, Link } from '@devquake/ui';
import { BookingForm } from '../components/booking-form';
import { localeOf, translator } from '../i18n';
import { venueBySlug } from '../lib/data';
import { closedDemo } from '../lib/demo-access';
import { weekHoursOf } from '../lib/hours-data';
import { todayIn } from '../lib/dates';

async function load({ ctx, params }: PluginPageProps) {
  if (!ctx.db) return null;
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue || !venue.booking.online) return null;
  return (await closedDemo(ctx.db, ctx, venue)) ? null : venue;
}

export async function generateMetadata(props: PluginPageProps): Promise<Metadata> {
  const t = translator(localeOf(props.ctx), 'booking');
  const venue = await load(props);
  // For guests with the link, not for search engines.
  const robots = { index: false, follow: false };
  return { title: venue ? t('title', { name: venue.name }) : t('closedTitle'), robots };
}

/** Book a table: a guest's request to the venue (an open route; the venue switches it on). */
export default async function Book(props: PluginPageProps) {
  const t = translator(localeOf(props.ctx), 'booking');
  const venue = await load(props);
  if (!venue)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('closedTitle')}</h1>
        <p>{t('closedBody')}</p>
      </section>
    );
  const week = await weekHoursOf(props.ctx.db!, venue.id);
  const tag = LOCALE_TAGS[localeOf(props.ctx)];
  // 2024-01-01 was a Monday: the day names come from the page language.
  const dayName = (i: number) =>
    new Intl.DateTimeFormat(tag, { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    );
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="font-display text-3xl font-bold">{t('title', { name: venue.name })}</h1>
      <p className="text-ink/70 dark:text-paper/70">{t('intro')}</p>
      <section aria-label={t('hoursTitle')} className="text-sm">
        <h2 className="font-semibold">{t('hoursTitle')}</h2>
        <ul className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 opacity-80">
          {week.map((h, i) => (
            <li key={i} className="contents">
              <span>{dayName(i)}</span>
              <span>{h ? `${h.opens} – ${h.closes}` : t('closed')}</span>
            </li>
          ))}
        </ul>
      </section>
      <BookingForm
        slug={venue.slug}
        today={todayIn(props.ctx.timeZone || 'UTC')}
        maxParty={venue.booking.maxParty}
        daysAhead={venue.booking.daysAhead}
        noticeHours={venue.booking.noticeHours}
        askEmail={Boolean(props.ctx.guestMail)}
      />
      {venue.menuPublic ? (
        <p className="text-sm">
          <Link href={`/m/${venue.slug}`} className="text-quake underline">
            {t('seeMenu')}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
