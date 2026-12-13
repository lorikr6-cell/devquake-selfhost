import { cookies } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { FloorNav } from '../components/floor-nav';
import { SettingsNav } from '../components/settings-nav';
import { TabletStaff } from '../components/tablet-staff';
import { TakeawayBoard, TakeawaySettingsForm } from '../components/takeaway-board';
import { localeOf, translator } from '../i18n';
import { staffList } from '../lib/floor';
import { floorActor, mayBook } from '../lib/floor-api';
import { formatMinor } from '../lib/model';
import { cardMinimum } from '../lib/stripe';
import { secretKeyFrom } from '../lib/secret-box';
import { TABLET_COOKIE } from '../lib/secure';
import { cardPayAvailable } from '../lib/stripe-data';
import { takeawayList, takeawayOf } from '../lib/takeaway-data';
import { onlinePayOf } from '../lib/takeaway-pay-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'takeaway')('title'), robots: { index: false } };
}

/** Takeaway and delivery orders: the owner, managers and waiters answer them; the owner also sets them up. */
export default async function Takeaway({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const tt = translator(localeOf(ctx), 'takeaway');
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  if (!found || !ctx.db) return <p>{t('floor.notTablet')}</p>;
  if (!found.actor)
    return (
      <section className="space-y-4">
        <h1 className="font-display text-3xl font-bold">{found.venue.name}</h1>
        <TabletStaff staff={await staffList(ctx.db, found.venue.id)} />
      </section>
    );
  if (!mayBook(found.actor)) return <p>{t('errors.notWaiter')}</p>;
  const { venue, actor } = found;
  const [orders, settings, onlinePay, cardReady] = await Promise.all([
    takeawayList(ctx.db, venue.id),
    takeawayOf(ctx.db, venue.id),
    onlinePayOf(ctx.db, venue.id),
    cardPayAvailable(ctx.db, venue, Number.MAX_SAFE_INTEGER, !!secretKeyFrom()),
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
      {actor.role === 'owner' ? (
        <TakeawaySettingsForm
          initial={settings}
          decimals={venue.decimals}
          onlinePay={onlinePay}
          cardMinMinor={cardMinimum(venue.currency, venue.decimals)}
          cardReady={cardReady}
          cardMin={`${formatMinor(cardMinimum(venue.currency, venue.decimals), venue.decimals)} ${venue.currency}`}
        />
      ) : null}
      <TakeawayBoard
        initial={orders}
        currency={venue.currency}
        decimals={venue.decimals}
        timeZone={ctx.timeZone || 'UTC'}
        prepMinutes={settings.prepMinutes}
      />
    </div>
  );
}
