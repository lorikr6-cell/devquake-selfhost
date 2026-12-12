import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { DemoPanel } from '../components/demo-panel';
import { VenueForm } from '../components/venue-form';
import { localeOf, translator } from '../i18n';
import { listStaff, listTablets, menuOf, venueOfOwner, venuesOfOwner } from '../lib/data';
import { feedbackStats } from '../lib/feedback-data';
import { landingOf } from '../lib/landing-data';
import { syncDarts } from '../lib/links';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('appName') };
}

/** The venue's admin home: setting it up the first time, then the overview with its sections. */
export default async function Home({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  if (!ctx.user || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('signIn.title')}</h1>
        <p>{ctx.db || !ctx.user ? t('signIn.body') : t('errors.unavailable')}</p>
        {ctx.user ? null : (
          <a href={`${ctx.hostUrl}/#account`} className="font-medium text-quake underline">
            {t('signIn.link')}
          </a>
        )}
      </section>
    );
  const [venue, both] = await Promise.all([
    venueOfOwner(ctx.db, ctx.user.id),
    venuesOfOwner(ctx.db, ctx.user.id),
  ]);
  if (!venue)
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="font-display text-3xl font-bold">{t('home.setupTitle')}</h1>
          <p className="text-ink/70 dark:text-paper/70">{t('home.setupBody')}</p>
        </header>
        <VenueForm />
        <section className="space-y-2 rounded-lg border border-dashed border-ink/20 p-4 dark:border-paper/20">
          <h2 className="font-semibold">{t('demo.homeTitle')}</h2>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('demo.setupOr')}</p>
          <DemoPanel hasDemo={!!both.demo} inDemo={false} hasOwn={false} />
        </section>
      </div>
    );
  // The darts copy for the public menu, refreshed while the owner uses Venue (ADR 0035).
  await syncDarts(ctx.db, venue.id, ctx.links).catch(() => undefined);
  const [menu, staff, tablets, feedback] = await Promise.all([
    menuOf(ctx.db, venue.id),
    listStaff(ctx.db, venue.id),
    listTablets(ctx.db, venue.id),
    feedbackStats(ctx.db, venue.id),
  ]);
  const tf = translator(localeOf(ctx), 'feedback');
  const tl = translator(localeOf(ctx), 'landing');
  const landing = await landingOf(ctx.db, venue.id);
  const cards = [
    {
      href: '/menu',
      title: t('nav.menu'),
      body: t('home.menuCount', { count: menu.items.length }),
    },
    { href: '/staff', title: t('nav.staff'), body: t('home.staffCount', { count: staff.length }) },
    {
      href: '/tablets',
      title: t('nav.tablets'),
      body: t('home.tabletCount', { count: tablets.length }),
    },
    {
      href: '/feedback',
      title: tf('tile'),
      body:
        feedback.count > 0
          ? `★ ${tf('average', { average: String(feedback.average) })} · ${tf('count', { count: String(feedback.count) })} · ${tf('lastWeek', { count: String(feedback.lastWeek) })}`
          : tf('tileNone'),
    },
    {
      href: '/landing',
      title: tl('homeTitle'),
      body: landing.enabled ? tl('homeOn', { url: `/v/${venue.slug}` }) : tl('homeOff'),
    },
    {
      href: '/settings',
      title: t('nav.settings'),
      body: `${venue.country} · ${venue.currency} · ${venue.vatRates.map((r) => `${r / 100} %`).join(', ')}`,
    },
  ];
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">{venue.name}</h1>
        <p className="text-sm text-ink/70 dark:text-paper/70">{t('home.adminOnly')}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="block rounded-lg border border-ink/10 p-4 hover:border-quake dark:border-paper/10"
            >
              <span className="font-semibold">{c.title}</span>
              <span className="mt-1 block text-sm text-ink/70 dark:text-paper/70">{c.body}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('home.publicMenu')}</h2>
        {venue.menuPublic ? (
          <p className="text-sm">
            {t('home.publicMenuOn')}{' '}
            <Link href={`/m/${venue.slug}`} className="font-medium text-quake underline">
              {`${ctx.baseUrl}/m/${venue.slug}`}
            </Link>
          </p>
        ) : (
          <p className="text-sm">{t('home.publicMenuOff')}</p>
        )}
      </section>
      <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{tl('homeTitle')}</h2>
        {landing.enabled ? (
          <p className="text-sm">
            <a href={`/v/${venue.slug}`} className="font-medium text-quake underline">
              {tl('homeOpen')}
            </a>{' '}
            · {`${ctx.baseUrl}/v/${venue.slug}`}
          </p>
        ) : (
          <p className="text-sm">{tl('homeOff')}</p>
        )}
      </section>
      {venue.isDemo ? null : (
        <section className="space-y-2 rounded-lg border border-dashed border-ink/20 p-4 dark:border-paper/20">
          <h2 className="font-semibold">{t('demo.homeTitle')}</h2>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('demo.homeBody')}</p>
          <DemoPanel hasDemo={!!both.demo} inDemo={false} hasOwn />
        </section>
      )}
      <p className="text-sm text-ink/60 dark:text-paper/60">{t('home.comingNext')}</p>
    </div>
  );
}
