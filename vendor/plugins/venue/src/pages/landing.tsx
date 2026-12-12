import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { LandingCover } from '../components/landing-cover';
import { LandingGallery } from '../components/landing-gallery';
import { photosOf } from '../lib/landing-photos';
import { LandingForm } from '../components/landing-form';
import { LandingShare } from '../components/landing-share';
import { PrintButton } from '../components/print-button';
import { plainQrSvg } from '@devquake/ui/qr';
import { localeOf, translator } from '../i18n';
import { coverOf } from '../lib/landing-cover';
import { landingOf } from '../lib/landing-data';
import { noticeOf } from '../lib/landing-notice';
import { sumViews, viewsOf } from '../lib/landing-views';
import { ownVenue } from '../lib/page';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'landing')('title'), robots: { index: false } };
}

/** The UTC day seven days ago (the week's numbers are the days after it). */
const weekAgo = () => new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);

/** The owner's editor of the public venue page `/v/<slug>`: on/off, look, sections, footer. */
export default async function LandingEditor({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'landing');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const [landing, cover, notice, month, photos] = await Promise.all([
    landingOf(db, venue.id),
    coverOf(db, venue.id),
    noticeOf(db, venue.id),
    viewsOf(db, venue.id, 30),
    photosOf(db, venue.id),
  ]);
  const week = sumViews(month.filter((r) => r.day > weekAgo()));
  const all = sumViews(month);
  const url = `${ctx.baseUrl}/v/${venue.slug}`;
  return (
    <section className="space-y-4">
      <div className="space-y-4 print:hidden">
        <h1 className="font-display text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/80 dark:text-paper/80">{t('intro')}</p>
        <LandingCover initial={cover} />
        <LandingGallery slug={venue.slug} initial={photos} />
        <LandingForm notice={notice} initial={landing} url={url} />
      </div>
      <section className="space-y-1 rounded-lg border border-ink/10 p-4 print:hidden dark:border-paper/10">
        <h2 className="font-semibold">{t('statsTitle')}</h2>
        {all.views === 0 ? (
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('statsNone')}</p>
        ) : (
          <ul className="text-sm">
            <li>{t('statsWeek', { views: week.views, scans: week.scans })}</li>
            <li>{t('statsMonth', { views: all.views, scans: all.scans })}</li>
          </ul>
        )}
        <p className="text-xs text-ink/60 dark:text-paper/60">{t('statsHint')}</p>
      </section>
      <LandingShare
        url={url}
        qr={plainQrSvg(`${url}?s=qr`)}
        name={venue.name}
        on={landing.enabled}
      />
      <p className="flex items-center gap-3 print:hidden">
        <PrintButton label={t('printButton')} href="/landing/print" />
        <span className="text-sm text-ink/70 dark:text-paper/70">{t('printHint')}</span>
      </p>
      <p className="print:hidden">
        <Link href="/" className={navButton}>
          ←
        </Link>
      </p>
    </section>
  );
}
