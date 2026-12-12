import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link, formatDateTime } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import { feedbackList, feedbackStats } from '../lib/feedback-data';
import { ownVenue } from '../lib/page';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'feedback')('ownerTitle'), robots: { index: false } };
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/**
 * What guests sent from the menu page their table's QR code opens (the owner's): the average and the count of the
 * star ratings, and the newest 200 feedbacks with their comments, searchable (?q=) and filterable by stars (?rating=).
 * No names: nothing about the guest is kept.
 */
export default async function Feedback({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale, 'feedback');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const q = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 60) : '';
  const ratingRaw = typeof searchParams.rating === 'string' ? Number(searchParams.rating) : 0;
  const rating = Number.isInteger(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : 0;
  const [stats, list] = await Promise.all([
    feedbackStats(db, venue.id),
    feedbackList(db, venue.id, { q, rating }),
  ]);
  const tz = ctx.timeZone || 'UTC';
  return (
    <section className="space-y-4">
      <h1 className="font-display text-3xl font-bold">{t('ownerTitle')}</h1>
      <p className="text-ink/80 dark:text-paper/80">{t('ownerHint')}</p>
      {stats.count > 0 ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <p className="text-3xl font-bold tabular-nums">
            ★ {t('average', { average: String(stats.average) })}
          </p>
          <p className="text-sm">
            {t('count', { count: String(stats.count) })} ·{' '}
            {t('lastWeek', { count: String(stats.lastWeek) })}
          </p>
          <ul className="flex flex-wrap gap-x-4 text-sm text-ink/70 dark:text-paper/70">
            {[5, 4, 3, 2, 1].map((n) => (
              <li key={n}>
                {n}★ {stats.stars[n - 1]}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <form className="flex flex-wrap gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={t('search')}
          aria-label={t('search')}
          className="w-full max-w-sm rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
        />
        <select
          name="rating"
          defaultValue={rating ? String(rating) : ''}
          aria-label={t('allStars')}
          className="rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
        >
          <option value="">{t('allStars')}</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {t('stars', { n })}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-quake px-4 py-2 font-medium text-white">
          {t('searchButton')}
        </button>
      </form>
      {list.length === 0 ? (
        <p className="text-ink/60 dark:text-paper/60">
          {stats.count === 0 && !q && !rating ? t('none') : t('noneFound')}
        </p>
      ) : (
        <ul className="space-y-2">
          {list.map((f) => (
            <li key={f.id} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
              <p className="font-semibold">
                <span aria-label={t('star', { n: f.rating })}>{stars(f.rating)}</span>
              </p>
              {f.comment ? <p className="mt-1 whitespace-pre-wrap">{f.comment}</p> : null}
              <p className="mt-1 text-xs text-ink/60 dark:text-paper/60">
                {f.tableName ? `${t('table', { name: f.tableName })} · ` : ''}
                {formatDateTime(f.createdAt, tz, 'datetime', locale)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link href="/" className={navButton}>
          {t('back')}
        </Link>
      </p>
    </section>
  );
}
