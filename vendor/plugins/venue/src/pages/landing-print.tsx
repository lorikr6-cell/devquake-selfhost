import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, Link } from '@devquake/ui';
import { PrintButton } from '../components/print-button';
import { listItems } from '../components/landing-menu-view';
import { localeOf, translator } from '../i18n';
import { feedbackStats } from '../lib/feedback-data';
import { rulesOf } from '../lib/happy-data';
import { weekHoursOf } from '../lib/hours-data';
import { ingredientNamesOf } from '../lib/ingredient-names';
import { ICONS, paletteOf, showRating } from '../lib/landing';
import { landingOf } from '../lib/landing-data';
import { notesOf } from '../lib/landing-notes';
import { loyaltyOf } from '../lib/loyalty-data';
import { logoOf } from '../lib/logo-data';
import { allergensOf, formatMinor } from '../lib/model';
import { ownVenue } from '../lib/page';
import { navButton } from '../lib/ui-classes';
import { publicMenu } from './public-menu';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'landing')('printTitle'), robots: { index: false } };
}

/**
 * The owner's printout of the venue page: the page itself (name, about, opening hours, what is good to know, contact
 * and links) on the first sheet, then every category of the menu on a sheet of its own, with the descriptions, what each
 * item is made of and the allergens, and no search field. Plain black on white; the accent colour for headings.
 */
export default async function LandingPrint({ ctx }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale, 'landing');
  const tr = translator(locale);
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const landing = await landingOf(db, venue.id);
  const p = paletteOf('light', landing.accent);
  const [week, stats, logo, menu, names, happy, loyalty] = await Promise.all([
    landing.showHours ? weekHoursOf(db, venue.id).catch(() => null) : null,
    landing.showRating ? feedbackStats(db, venue.id) : null,
    logoOf(db, venue.id).catch(() => null),
    landing.showMenu && venue.menuPublic ? publicMenu(db, venue).catch(() => null) : null,
    ingredientNamesOf(db, venue.id),
    rulesOf(db, venue.id).catch(() => []),
    loyaltyOf(db, venue.id).catch(() => null),
  ]);
  const tag = LOCALE_TAGS[locale];
  const dayName = (i: number) =>
    new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    );
  const address = landing.address || venue.legal.address;
  const phone = landing.phone || venue.legal.phone;
  const notes = notesOf({
    menuShown: !!menu && menu.items.length > 0,
    happyHours: happy.length > 0,
    loyalty: loyalty ? { on: loyalty.on, stamps: loyalty.stamps, reward: loyalty.reward } : null,
    cardPay: false,
    booking: venue.booking,
    guestOrders: venue.guestOrders,
  });
  const sheets = menu
    ? menu.categories
        .map((c) => ({ c, items: listItems(menu, names, c.id) }))
        .filter((s) => s.items.length > 0)
    : [];
  return (
    <div className="space-y-6 bg-white text-black">
      <style>{`@media print { header, footer, nav, .dq-tips, .no-print { display: none !important; } .print-sheet { break-before: page; } }`}</style>
      <div className="no-print flex flex-wrap items-center gap-3">
        <PrintButton label={t('printButton')} primary />
        <Link href="/landing" className={navButton}>
          ←
        </Link>
        <p className="text-sm text-ink/70">{t('printHint')}</p>
      </div>
      <section className="space-y-4 text-center">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="mx-auto h-24 w-24 object-contain" />
        ) : null}
        <h1 className="font-display text-4xl font-bold" style={{ color: p.accent }}>
          {venue.name}
        </h1>
        {landing.tagline ? <p className="text-lg">{landing.tagline}</p> : null}
        {stats && showRating(landing, stats.count) ? (
          <p>{t('ratingLine', { average: String(stats.average), count: String(stats.count) })}</p>
        ) : null}
        {landing.about ? <p className="whitespace-pre-wrap text-left">{landing.about}</p> : null}
        {week ? (
          <div className="text-left">
            <h2 className="font-display text-xl font-bold" style={{ color: p.accent }}>
              {t('hoursTitle')}
            </h2>
            <ul className="grid grid-cols-[auto_1fr] gap-x-6">
              {week.map((hours, i) => (
                <li key={i} className="contents">
                  <span className="font-medium">{dayName(i)}</span>
                  <span className="tabular-nums">
                    {hours ? `${hours.opens} – ${hours.closes}` : t('closed')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {notes.length > 0 ? (
          <div className="text-left">
            <h2 className="font-display text-xl font-bold" style={{ color: p.accent }}>
              {t('knowTitle')}
            </h2>
            <ul className="space-y-0.5 text-sm">
              {notes.map((n) => (
                <li key={n.key}>✦ {t(n.key, n.values)}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {address || phone || landing.email || landing.links.length > 0 ? (
          <div className="text-left text-sm">
            <h2 className="font-display text-xl font-bold" style={{ color: p.accent }}>
              {t('findUs')}
            </h2>
            {address ? <p>📍 {address}</p> : null}
            {phone ? <p>📞 {phone}</p> : null}
            {landing.email ? <p>✉️ {landing.email}</p> : null}
            {landing.links.map((l, i) => (
              <p key={i}>
                {ICONS[l.icon]} {l.label}: {l.url}
              </p>
            ))}
          </div>
        ) : null}
      </section>
      {sheets.map(({ c, items }) => (
        <section key={c.id} className="print-sheet space-y-3">
          <h2 className="font-display text-3xl font-bold" style={{ color: p.accent }}>
            {c.name}
          </h2>
          <ul className="space-y-3">
            {items.map((i) => (
              <li key={i.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{i.name}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatMinor(i.priceMinor, menu!.decimals)} {menu!.currency}
                  </span>
                </div>
                {i.description ? (
                  i.ingredients.length === 0 ? (
                    <p className="font-display text-sm italic">✦ {i.description}</p>
                  ) : (
                    <p className="text-sm">{i.description}</p>
                  )
                ) : null}
                {i.ingredients.length > 0 ? (
                  <p className="text-sm">
                    <span className="font-medium">{t('madeWithItems')}</span>{' '}
                    {i.ingredients.join(', ')}
                  </p>
                ) : null}
                {i.allergens ? (
                  <p className="text-xs">
                    {tr('publicMenu.allergens')}{' '}
                    {allergensOf(i.allergens)
                      .map((a) => tr(`menu.allergens.${a}`))
                      .join(', ')}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="text-xs">{tr('publicMenu.vatNote')}</p>
        </section>
      ))}
    </div>
  );
}
