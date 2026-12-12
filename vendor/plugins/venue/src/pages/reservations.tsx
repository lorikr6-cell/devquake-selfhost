import { cookies } from 'next/headers';
import { BookingRequests } from '../components/booking-requests';
import { openRequests } from '../lib/booking-data';
import { navButton } from '../lib/ui-classes';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { ReservationsView } from '../components/reservations-view';
import { localeOf, translator } from '../i18n';
import { isIsoDate, todayIn } from '../lib/dates';
import { listTables } from '../lib/floor';
import { floorActor } from '../lib/floor-api';
import { reservationsOfDay } from '../lib/reservations-data';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('reservations.nav'), robots: { index: false } };
}

/** Bookings by day: for the owner, managers and waiters (kitchen and bar staff never see them). */
export default async function Reservations({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const allowed = found?.actor && ['owner', 'manager', 'waiter'].includes(found.actor.role);
  if (!found || !ctx.db || !allowed)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('reservations.title')}</h1>
        <p>{t('reservations.staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('reservations.backToFloor')}
        </Link>
      </section>
    );
  const today = todayIn(ctx.timeZone || 'UTC');
  const raw = typeof searchParams.day === 'string' ? searchParams.day : '';
  const day = isIsoDate(raw) ? raw : today;
  const [reservations, tables, requests] = await Promise.all([
    reservationsOfDay(ctx.db, found.venue.id, day),
    listTables(ctx.db, found.venue.id),
    openRequests(ctx.db, found.venue.id, today),
  ]);
  return (
    <div className="space-y-6">
      <FloorNav
        t={t}
        role={found.actor!.role}
        current="/reservations"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
        requests={requests.length}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('reservations.title')} · {found.venue.name}
      </h1>
      <BookingRequests requests={requests} />
      <ReservationsView
        key={day}
        day={day}
        today={today}
        initial={reservations}
        tables={tables.map((x) => ({ id: x.id, name: x.name, seats: x.seats, code: x.code }))}
      />
    </div>
  );
}
