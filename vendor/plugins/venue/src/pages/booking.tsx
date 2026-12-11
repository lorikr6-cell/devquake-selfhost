import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, Link } from '@devquake/ui';
import { BookingCancel } from '../components/booking-status';
import { localeOf, translator } from '../i18n';
import { BOOKING_CODE, guestCanCancel } from '../lib/booking';
import { reservationByCode } from '../lib/booking-data';
import { formatDayLong, todayIn } from '../lib/dates';

export async function generateMetadata({ ctx }: PluginPageProps): Promise<Metadata> {
  return {
    title: translator(localeOf(ctx), 'booking')('statusTitle'),
    robots: { index: false, follow: false },
  };
}

/** The guest's own booking (its code is the key): the venue's answer, and a way to cancel. */
export default async function BookingStatus({ ctx, params }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale, 'booking');
  const code = params.code ?? '';
  const found =
    ctx.db && BOOKING_CODE.test(code)
      ? await reservationByCode(ctx.db, code).catch(() => null)
      : null;
  if (!found)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('notFoundTitle')}</h1>
        <p>{t('notFoundBody')}</p>
      </section>
    );
  const { reservation: r, venueName, slug } = found;
  const today = todayIn(ctx.timeZone || 'UTC');
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="font-display text-3xl font-bold">{venueName}</h1>
      <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <p className="text-lg font-semibold">{t(`state.${r.status}`)}</p>
        <p>
          {formatDayLong(r.day, LOCALE_TAGS[locale])} · {r.time} ·{' '}
          {t('people', { count: r.partySize })}
        </p>
        <p className="text-sm opacity-80">
          {r.guestName}
          {r.phone ? ` · ${r.phone}` : ''}
        </p>
        <p className="text-sm opacity-70">{t(`stateHint.${r.status}`)}</p>
      </section>
      <BookingCancel code={code} canCancel={guestCanCancel(r.status, r.day, today)} />
      <p className="text-xs opacity-70">{t('keepLink')}</p>
      <p className="text-sm">
        <Link href={`/book/${slug}`} className="text-quake underline">
          {t('bookAgain')}
        </Link>
      </p>
    </div>
  );
}
