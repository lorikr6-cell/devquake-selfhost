import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS } from '@devquake/ui';
import { GuestCall } from '../components/guest-call';
import { GuestFeedback } from '../components/guest-feedback';
import { LandingMenu } from '../components/landing-menu-view';
import { LandingOrder } from '../components/landing-order';
import { LandingTakeaway } from '../components/landing-takeaway';
import { takeawayCartKey } from '../lib/landing-cart';
import { LandingShell } from '../components/landing-shell';
import { loadSkin } from '../components/landing-skin';
import { localeOf, translator } from '../i18n';
import { lastCallOfTable } from '../lib/calls';
import { feedbackStats } from '../lib/feedback-data';
import { rulesOf } from '../lib/happy-data';
import { weekHoursOf } from '../lib/hours-data';
import { ingredientNamesOf } from '../lib/ingredient-names';
import { ICONS, paletteOf, showRating } from '../lib/landing';
import { plainQrSvg } from '@devquake/ui/qr';
import { photosOf } from '../lib/landing-photos';
import { LandingPhotosView } from '../components/landing-photos-view';
import { minimumOrder, offersAny } from '../lib/takeaway';
import { cardMinimum } from '../lib/stripe';
import { takeawayOf } from '../lib/takeaway-data';
import { takeawayPayOffer } from '../lib/takeaway-pay-data';
import { coverVersion } from '../lib/landing-cover';
import { guestTable, loadLanding, orderView } from '../lib/landing-load';
import { notesOf } from '../lib/landing-notes';
import { noticeOf } from '../lib/landing-notice';
import { countView } from '../lib/landing-views';
import { loyaltyOf } from '../lib/loyalty-data';
import { logoOf } from '../lib/logo-data';
import { secretKeyFrom } from '../lib/secret-box';
import { cardPayStateOf } from '../lib/stripe-data';
import { publicMenu } from './public-menu';
import { TakeawayPaused } from '../components/takeaway-paused';
import { pausedUntil } from '../lib/takeaway-pause';
import { laterTimes } from '../lib/takeaway-later';

export async function generateMetadata(props: PluginPageProps): Promise<Metadata> {
  const t = translator(localeOf(props.ctx), 'landing');
  const found = await loadLanding(props.ctx, props.params.slug, props.searchParams.t);
  if (!found) return { title: t('goneTitle'), robots: { index: false, follow: false } };
  const { venue, landing } = found;
  return {
    title: landing.tagline ? `${venue.name} · ${landing.tagline}` : venue.name,
    description: landing.about.slice(0, 160) || landing.tagline || undefined,
  };
}

/**
 * The venue's own page for guests (open route, off until the owner switches it on): name, tagline, about, the menu
 * (a few items listed, many as categories that open their own page), what is good to know, opening hours, the average
 * rating, the way to book or call, and a footer with contact details and links. A guest who came from a table's QR code
 * (`?t=<code>`) can also order from it, call the waiter and rate the visit. Made from what Venue already knows; the
 * colours are the owner's theme and accent.
 */
export default async function LandingPublic(props: PluginPageProps) {
  const { ctx } = props;
  const locale = localeOf(ctx);
  const t = translator(locale, 'landing');
  const found = await loadLanding(ctx, props.params.slug, props.searchParams.t);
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
  const isOwner = ctx.user?.id === venue.ownerUserId;
  if (!isOwner && !prefetch) await countView(db, venue.id, props.searchParams.s === 'qr');
  const p = paletteOf(landing.theme, landing.accent);
  const showMenu = landing.showMenu && venue.menuPublic;
  const [
    notice,
    cover,
    week,
    stats,
    logo,
    menu,
    names,
    skin,
    table,
    happy,
    loyalty,
    card,
    takeaway,
    photos,
  ] = await Promise.all([
    noticeOf(db, venue.id),
    coverVersion(db, venue.id),
    landing.showHours ? weekHoursOf(db, venue.id).catch(() => null) : null,
    landing.showRating ? feedbackStats(db, venue.id) : null,
    logoOf(db, venue.id).catch(() => null),
    showMenu ? publicMenu(db, venue).catch(() => null) : null,
    showMenu ? ingredientNamesOf(db, venue.id) : new Map<number, string[]>(),
    loadSkin(db, venue, p),
    guestTable(db, venue, props.searchParams),
    rulesOf(db, venue.id).catch(() => []),
    loyaltyOf(db, venue.id).catch(() => null),
    cardPayStateOf(db, venue.id, secretKeyFrom() !== null).catch(() => null),
    takeawayOf(db, venue.id),
    photosOf(db, venue.id),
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
  const card_ = { background: p.card, borderColor: p.border };
  const tableCode = table?.code ?? null;
  // Guests order from their table only when the venue allows it and the page carries the table.
  const tableOrderCode = venue.guestOrders && menu ? tableCode : null;
  // A guest without a table can order for pickup or delivery when the venue offers it.
  // A running pause takes the order bar away and says until when.
  const offered = !table && menu && offersAny(takeaway);
  const paused = offered ? await pausedUntil(db, venue.id) : null;
  const takeawayKey = offered && !paused ? takeawayCartKey(venue.slug) : null;
  const laterChoices = takeawayKey
    ? (await laterTimes(db, venue.id, ctx.timeZone, takeaway.prepMinutes)).times
    : [];
  const orderCode = tableOrderCode ?? takeawayKey;
  const [initialOrder, lastCall] = await Promise.all([
    tableOrderCode && table ? orderView(db, venue.id, table.id) : null,
    table ? lastCallOfTable(db, venue.id, table.id).catch(() => null) : null,
  ]);
  const notes = notesOf({
    menuShown: !!menu && menu.items.length > 0,
    happyHours: happy.length > 0,
    loyalty: loyalty ? { on: loyalty.on, stamps: loyalty.stamps, reward: loyalty.reward } : null,
    cardPay: !!card?.available && card.on && card.mode === 'live',
    booking: venue.booking,
    guestOrders: venue.guestOrders,
  });
  return (
    <LandingShell ctx={ctx} locale={locale} p={p} isOwner={isOwner} editLabel={t('homeEdit')}>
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

      {photos.length > 0 ? (
        <section className="mx-auto max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-bold">{t('galleryTitle')}</h2>
          <LandingPhotosView
            slug={venue.slug}
            photos={photos}
            muted={{ color: p.muted }}
            card={{ background: p.card, borderColor: p.border }}
          />
        </section>
      ) : null}

      {menu && menu.items.length > 0 ? (
        <LandingMenu
          menu={menu}
          names={names}
          slug={venue.slug}
          table={tableCode}
          orderCode={orderCode}
          skin={skin}
          t={t}
        />
      ) : null}

      {week || venue.slug ? (
        <section className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-[1fr_auto]">
          {week ? (
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold">{t('hoursTitle')}</h2>
              <ul
                className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-xl border p-4"
                style={card_}
              >
                {week.map((hours, i) => (
                  <li key={i} className="contents">
                    <span className="font-medium">{dayName(i)}</span>
                    <span className="tabular-nums" style={hours ? undefined : { color: p.muted }}>
                      {hours ? `${hours.opens} – ${hours.closes}` : t('closed')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {/* The same card as "Share and print" in the editor: the name, our own QR and the invitation to scan. */}
          <div
            className="mx-auto w-full max-w-56 self-end rounded-xl border p-4 text-center sm:mx-0 sm:w-56"
            style={{ borderColor: p.border, background: '#ffffff', color: '#000000' }}
          >
            <p className="text-lg font-bold">{venue.name}</p>
            <div
              className="mx-auto my-2 w-full bg-white"
              // Our own SVG made from the page's address (no user content), the one the editor shows.
              dangerouslySetInnerHTML={{
                __html: plainQrSvg(`${ctx.baseUrl}/v/${venue.slug}?s=qr`),
              }}
            />
            <p className="text-xs">{t('qrScan')}</p>
          </div>
        </section>
      ) : null}

      {notes.length > 0 ? (
        <section className="mx-auto max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-bold">{t('knowTitle')}</h2>
          <ul className="space-y-1 rounded-xl border p-4 text-sm" style={card_}>
            {notes.map((n) => (
              <li key={n.key} className="flex gap-2">
                <span aria-hidden style={{ color: p.accent }}>
                  ✦
                </span>
                <span>{t(n.key, n.values)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {table ? (
        <section className="mx-auto max-w-2xl space-y-3">
          <GuestCall
            code={table.code}
            waiterName={null}
            initial={
              lastCall
                ? { status: lastCall.status, at: lastCall.createdAt, by: lastCall.answeredBy }
                : null
            }
          />
          <GuestFeedback code={table.code} />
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
                  style={card_}
                >
                  <span aria-hidden>{ICONS[l.icon]}</span>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </footer>

      {paused ? <TakeawayPaused ctx={ctx} until={paused} /> : null}

      {takeawayKey && menu ? (
        <LandingTakeaway
          askEmail={Boolean(ctx.guestMail)}
          times={laterChoices}
          slug={venue.slug}
          catalog={menu.items
            .filter((i) => i.available)
            .map((i) => ({ id: i.id, name: i.name, priceMinor: i.priceMinor }))}
          currency={menu.currency}
          decimals={menu.decimals}
          pickup={takeaway.pickupOn}
          delivery={takeaway.deliveryOn}
          minMinor={minimumOrder(
            takeaway.minMinor,
            await takeawayPayOffer(db, venue, secretKeyFrom() !== null),
            cardMinimum(venue.currency, venue.decimals),
          )}
          prepMinutes={takeaway.prepMinutes}
          deliveryNote={takeaway.deliveryNote}
          accent={skin.bar}
          pay={await takeawayPayOffer(db, venue, secretKeyFrom() !== null)}
        />
      ) : null}

      {tableOrderCode && menu ? (
        <LandingOrder
          code={tableOrderCode}
          catalog={menu.items
            .filter((i) => i.available)
            .map((i) => ({ id: i.id, name: i.name, priceMinor: i.priceMinor }))}
          currency={menu.currency}
          decimals={menu.decimals}
          initial={initialOrder}
          accent={skin.bar}
        />
      ) : null}
    </LandingShell>
  );
}
