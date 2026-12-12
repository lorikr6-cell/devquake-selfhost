import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, LanguagePicker, Link } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import { venueBySlug } from '../lib/data';
import { feedbackStats } from '../lib/feedback-data';
import { weekHoursOf } from '../lib/hours-data';
import { ICONS, paletteOf, showRating } from '../lib/landing';
import { coverVersion } from '../lib/landing-cover';
import { landingOf } from '../lib/landing-data';
import { noticeOf } from '../lib/landing-notice';
import { logoOf } from '../lib/logo-data';
import { formatMinor } from '../lib/model';
import { headers } from 'next/headers';
import { designOf } from '../lib/design';
import { countView } from '../lib/landing-views';
import { DesignedMenu, publicMenu } from './public-menu';

async function load({ ctx, params }: PluginPageProps) {
  if (!ctx.db) return null;
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue) return null;
  const landing = await landingOf(ctx.db, venue.id);
  return landing.enabled ? { venue, landing } : null;
}

export async function generateMetadata(props: PluginPageProps): Promise<Metadata> {
  const t = translator(localeOf(props.ctx), 'landing');
  const found = await load(props);
  if (!found) return { title: t('goneTitle'), robots: { index: false, follow: false } };
  const { venue, landing } = found;
  return {
    title: landing.tagline ? `${venue.name} · ${landing.tagline}` : venue.name,
    description: landing.about.slice(0, 160) || landing.tagline || undefined,
  };
}

/**
 * The venue's own page for guests (open route, off until the owner switches it on): name, tagline, about, the
 * menu with prices, opening hours, the average rating, the way to book or call, and a footer with contact
 * details and links. Made from what Venue already knows; the colours are the owner's theme and accent.
 */
export default async function LandingPublic(props: PluginPageProps) {
  const { ctx } = props;
  const locale = localeOf(ctx);
  const t = translator(locale, 'landing');
  const found = await load(props);
  if (!found)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('goneTitle')}</h1>
        <p>{t('goneBody')}</p>
      </section>
    );
  const { venue, landing } = found;
  const db = ctx.db!;
  // One count per opening (numbers only, see migration 0046): not the owner looking at their own page, not a browser's
  // prefetch of the link. `?s=qr` marks the printed QR code.
  const h = await headers();
  const prefetch = h.has('next-router-prefetch') || /prefetch/i.test(h.get('sec-purpose') ?? '');
  if (ctx.user?.id !== venue.ownerUserId && !prefetch)
    await countView(db, venue.id, props.searchParams.s === 'qr');
  const p = paletteOf(landing.theme, landing.accent);
  const [notice, cover, week, stats, logo, menu, designed] = await Promise.all([
    noticeOf(db, venue.id),
    coverVersion(db, venue.id),
    landing.showHours ? weekHoursOf(db, venue.id).catch(() => null) : null,
    landing.showRating ? feedbackStats(db, venue.id) : null,
    logoOf(db, venue.id).catch(() => null),
    landing.showMenu && venue.menuPublic ? publicMenu(db, venue).catch(() => null) : null,
    // The owner's menu design (background, font, colours) when they show it on the public menu.
    landing.showMenu && venue.menuPublic
      ? designOf(db, venue.id)
          .then((d) => d.onPublic)
          .catch(() => false)
      : false,
  ]);
  const tag = LOCALE_TAGS[locale];
  // 2024-01-01 was a Monday: the day names come from the page language.
  const dayName = (i: number) =>
    new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    );
  const address = landing.address || venue.legal.address;
  const phone = landing.phone || venue.legal.phone;
  const email = landing.email;
  const cta = { background: p.accent, color: p.onAccent };
  const card = { background: p.card, borderColor: p.border };
  const sections = menu
    ? menu.categories.filter((c) => menu.items.some((i) => i.categoryId === c.id && i.available))
    : [];
  const isOwner = ctx.user?.id === venue.ownerUserId;
  return (
    <>
      {/* The venue's own presentation: DevQuake's app bar is hidden while this page is shown (the language picker
          and, for the owner, the way back to the editor stay). */}
      <style>{'header[data-app-toolbar]{display:none}'}</style>
      <div className="mb-3 flex items-center justify-end gap-3 text-sm">
        {isOwner ? (
          <Link href="/landing" className="mr-auto underline">
            {t('homeEdit')}
          </Link>
        ) : null}
        <LanguagePicker label={translator(locale)('nav.language')} />
      </div>
      <div
        className="-mx-4 space-y-8 px-4 py-8 sm:mx-0 sm:rounded-2xl sm:px-8"
        style={{ background: p.bg, color: p.fg }}
      >
        {cover > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/landing-cover/${venue.slug}?v=${cover}`}
            alt=""
            className="-mx-4 -mt-8 block h-48 w-[calc(100%+2rem)] max-w-none object-cover sm:mx-0 sm:mt-0 sm:w-full sm:rounded-xl"
          />
        ) : null}
        {notice.on && notice.text ? (
          <p role="status" className="rounded-xl px-4 py-3 text-center font-medium" style={cta}>
            {notice.text}
          </p>
        ) : null}
        <header className="space-y-3 text-center">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="mx-auto h-20 w-20 rounded-full object-contain" />
          ) : (
            <div
              aria-hidden
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold"
              style={cta}
            >
              {venue.name.trim().charAt(0).toUpperCase()}
            </div>
          )}
          <h1 className="font-display text-4xl font-bold">{venue.name}</h1>
          {landing.tagline ? (
            <p className="text-lg" style={{ color: p.muted }}>
              {landing.tagline}
            </p>
          ) : null}
          {stats && showRating(landing, stats.count) ? (
            <p className="font-medium" style={{ color: p.accent }}>
              {t('ratingLine', { average: String(stats.average), count: String(stats.count) })}
            </p>
          ) : null}
          <p className="flex flex-wrap justify-center gap-3 pt-2">
            {venue.booking.online ? (
              <a
                href={`/book/${venue.slug}`}
                className="rounded-full px-6 py-3 font-semibold"
                style={cta}
              >
                {t('bookCta')}
              </a>
            ) : phone ? (
              <a
                href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
                className="rounded-full px-6 py-3 font-semibold"
                style={cta}
              >
                {t('callCta')}
              </a>
            ) : null}
          </p>
        </header>

        {landing.about ? (
          <section className="mx-auto max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold">{t('aboutTitle')}</h2>
            <p className="whitespace-pre-wrap">{landing.about}</p>
          </section>
        ) : null}

        {menu && designed && sections.length > 0 ? (
          <section className="mx-auto max-w-2xl space-y-4">
            {/* As the owner designed it (no filter field here: that is on the online menu page). */}
            <DesignedMenu db={db} venue={venue} embedded t={translator(locale)} />
            <p>
              <a
                href={`/m/${venue.slug}`}
                className="font-medium underline"
                style={{ color: p.accent }}
              >
                {t('fullMenu')} →
              </a>
            </p>
          </section>
        ) : null}

        {menu && !designed && sections.length > 0 ? (
          <section className="mx-auto max-w-2xl space-y-4">
            <h2 className="font-display text-2xl font-bold">{t('menuTitle')}</h2>
            {sections.map((c) => (
              <div key={c.id} className="space-y-2 rounded-xl border p-4" style={card}>
                <h3 className="font-semibold" style={{ color: p.accent }}>
                  {c.name}
                </h3>
                <ul className="space-y-2">
                  {menu.items
                    .filter((i) => i.categoryId === c.id && i.available)
                    .map((i) => (
                      <li key={i.id} className="flex items-baseline justify-between gap-4">
                        <span>
                          <span className="font-medium">{i.name}</span>
                          {i.description ? (
                            <span className="block text-sm" style={{ color: p.muted }}>
                              {i.description}
                            </span>
                          ) : null}
                        </span>
                        <span className="whitespace-nowrap font-medium tabular-nums">
                          {i.wasMinor ? (
                            <s className="mr-1 text-sm font-normal" style={{ color: p.muted }}>
                              {formatMinor(i.wasMinor, menu.decimals)}
                            </s>
                          ) : null}
                          {formatMinor(i.priceMinor, menu.decimals)} {menu.currency}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            <p>
              <a
                href={`/m/${venue.slug}`}
                className="font-medium underline"
                style={{ color: p.accent }}
              >
                {t('fullMenu')} →
              </a>
            </p>
          </section>
        ) : null}

        {week ? (
          <section className="mx-auto max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold">{t('hoursTitle')}</h2>
            <ul
              className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-xl border p-4"
              style={card}
            >
              {week.map((h, i) => (
                <li key={i} className="contents">
                  <span className="font-medium">{dayName(i)}</span>
                  <span className="tabular-nums" style={h ? undefined : { color: p.muted }}>
                    {h ? `${h.opens} – ${h.closes}` : t('closed')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer
          className="mx-auto max-w-2xl space-y-4 border-t pt-6 text-sm"
          style={{ borderColor: p.border }}
        >
          {address || phone || email ? (
            <div className="space-y-1">
              <h2 className="font-semibold">{t('findUs')}</h2>
              {address ? <p>📍 {address}</p> : null}
              {phone ? (
                <p>
                  📞{' '}
                  <a href={`tel:${phone.replace(/[^0-9+]/g, '')}`} className="underline">
                    {phone}
                  </a>
                </p>
              ) : null}
              {email ? (
                <p>
                  ✉️{' '}
                  <a href={`mailto:${email}`} className="underline">
                    {email}
                  </a>
                </p>
              ) : null}
            </div>
          ) : null}
          {landing.links.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {landing.links.map((l, i) => (
                <li key={i}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5"
                    style={card}
                  >
                    <span aria-hidden>{ICONS[l.icon]}</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <p style={{ color: p.muted }}>{t('madeWith')}</p>
        </footer>
      </div>
    </>
  );
}
