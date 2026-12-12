import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { LandingCover } from '../components/landing-cover';
import { LandingForm } from '../components/landing-form';
import { LandingShare } from '../components/landing-share';
import { plainQrSvg } from '@devquake/ui/qr';
import { localeOf, translator } from '../i18n';
import { coverOf } from '../lib/landing-cover';
import { landingOf } from '../lib/landing-data';
import { noticeOf } from '../lib/landing-notice';
import { ownVenue } from '../lib/page';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'landing')('title'), robots: { index: false } };
}

/** The owner's editor of the public venue page `/v/<slug>`: on/off, look, sections, footer. */
export default async function LandingEditor({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'landing');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const [landing, cover, notice] = await Promise.all([
    landingOf(db, venue.id),
    coverOf(db, venue.id),
    noticeOf(db, venue.id),
  ]);
  const url = `${ctx.baseUrl}/v/${venue.slug}`;
  return (
    <section className="space-y-4">
      <div className="space-y-4 print:hidden">
        <h1 className="font-display text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/80 dark:text-paper/80">{t('intro')}</p>
        <LandingCover initial={cover} />
        <LandingForm notice={notice} initial={landing} url={url} />
      </div>
      <LandingShare url={url} qr={plainQrSvg(url)} name={venue.name} on={landing.enabled} />
      <p className="print:hidden">
        <Link href="/" className={navButton}>
          ←
        </Link>
      </p>
    </section>
  );
}
