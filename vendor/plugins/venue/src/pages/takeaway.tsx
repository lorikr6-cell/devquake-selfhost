import { cookies, headers } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { SettingsNav } from '../components/settings-nav';
import { TabletStaff } from '../components/tablet-staff';
import { TakeawayBoard, TakeawaySettingsForm } from '../components/takeaway-board';
import { localeOf, translator } from '../i18n';
import { staffList } from '../lib/floor';
import { floorActor, mayBook } from '../lib/floor-api';
import { loyaltyOf } from '../lib/loyalty-data';
import { formatMinor } from '../lib/model';
import { cardMinimum } from '../lib/stripe';
import { secretKeyFrom } from '../lib/secret-box';
import { TABLET_COOKIE } from '../lib/secure';
import { cardPayAvailable } from '../lib/stripe-data';
import { takeawayByCode, takeawayList, takeawayOf } from '../lib/takeaway-data';
import { onlinePayOf } from '../lib/takeaway-pay-data';
import { pausedUntil } from '../lib/takeaway-pause';
import { laterOn } from '../lib/takeaway-later';
import { offersAny } from '../lib/takeaway';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'takeaway')('title'), robots: { index: false } };
}

/** Takeaway and delivery orders: the owner, managers and waiters answer them; the owner also sets them up. */
export default async function Takeaway({ ctx, searchParams }: PluginPageProps) {
  // A guest's QR code (on their order page) leads here: /takeaway?scan=<their order's code>.
  const scan =
    typeof searchParams.scan === 'string' && /^[a-zA-Z2-9]{12}$/.test(searchParams.scan)
      ? searchParams.scan
      : null;
  const t = translator(localeOf(ctx));
  const tt = translator(localeOf(ctx), 'takeaway');
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  // An Android phone that did not open the app by itself gets a link that does.
  const android = !!scan && /Android/i.test((await headers()).get('user-agent') ?? '');
  if (!found || !ctx.db)
    return scan ? (
      <section className="space-y-3">
        <p>{tt('scanSignIn')}</p>
        {android ? (
          <p>
            <a
              href={`intent://${new URL(ctx.baseUrl).host}/scan/${scan}#Intent;scheme=https;package=com.devquake.venue;end`}
              className="text-quake underline"
            >
              {tt('scanOpenApp')}
            </a>
          </p>
        ) : null}
        <p>
          <Link href={`/o/${scan}`} className="text-quake underline">
            {tt('scanGuest')}
          </Link>
        </p>
      </section>
    ) : (
      <p>{t('floor.notTablet')}</p>
    );
  if (!found.actor)
    return (
      <section className="space-y-4">
        <h1 className="font-display text-3xl font-bold">{found.venue.name}</h1>
        <TabletStaff staff={await staffList(ctx.db, found.venue.id)} />
      </section>
    );
  if (!mayBook(found.actor)) return <p>{t('errors.notWaiter')}</p>;
  const { venue, actor } = found;
  const scanned = scan ? await takeawayByCode(ctx.db, scan).catch(() => null) : null;
  const ownScan = scanned && scanned.venueId === venue.id ? scanned.order : null;
  const [orders, settings, onlinePay, cardReady, loyalty, paused, later] = await Promise.all([
    takeawayList(ctx.db, venue.id),
    takeawayOf(ctx.db, venue.id),
    onlinePayOf(ctx.db, venue.id),
    cardPayAvailable(ctx.db, venue, Number.MAX_SAFE_INTEGER, !!secretKeyFrom()),
    loyaltyOf(ctx.db, venue.id),
    pausedUntil(ctx.db, venue.id),
    laterOn(ctx.db, venue.id),
  ]);
  return (
    <div className="space-y-4">
      {/* The owner comes from Settings (where the takeaway settings are looked for), staff from the floor. */}
      {actor.role === 'owner' ? (
        <SettingsNav t={t} current="/takeaway" />
      ) : (
        <FloorNav
          db={ctx.db}
          venueId={venue.id}
          timeZone={ctx.timeZone}
          t={t}
          role={actor.role}
          current="/takeaway"
          floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
        />
      )}
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-bold">{tt('title')}</h1>
        <p className="opacity-80">{tt('intro')}</p>
      </header>
      {/* After a scan the order comes first: the settings are back with all the orders. */}
      {actor.role === 'owner' && !ownScan ? (
        <TakeawaySettingsForm
          initial={settings}
          initialLater={later}
          decimals={venue.decimals}
          onlinePay={onlinePay}
          cardMinMinor={cardMinimum(venue.currency, venue.decimals)}
          cardReady={cardReady}
          cardMin={`${formatMinor(cardMinimum(venue.currency, venue.decimals), venue.decimals)} ${venue.currency}`}
        />
      ) : null}
      {scan && !ownScan ? (
        <p role="alert" className="font-medium text-red-700">
          {tt('scanUnknown')}
        </p>
      ) : null}
      <TakeawayBoard
        key={scan ?? ''}
        scanned={ownScan}
        initial={orders}
        currency={venue.currency}
        decimals={venue.decimals}
        timeZone={ctx.timeZone || 'UTC'}
        prepMinutes={settings.prepMinutes}
        loyaltyOn={loyalty.on}
        rewardBp={loyalty.rewardBp}
        pausedUntil={paused}
        canPause={offersAny(settings)}
      />
    </div>
  );
}
