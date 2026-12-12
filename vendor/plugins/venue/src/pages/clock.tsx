import { cookies } from 'next/headers';
import { navButton } from '../lib/ui-classes';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { ClockView } from '../components/clock-view';
import { localeOf, translator } from '../i18n';
import { monthOf } from '../lib/clock';
import { hoursOf, onShiftNow, openEntryOf } from '../lib/clock-data';
import { todayIn } from '../lib/dates';
import { floorActor } from '../lib/floor-api';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('clock.nav'), robots: { index: false } };
}

/** Clocking in and out and the month's hours, for the staff on the venue's tablet (and the owner). */
export default async function Clock({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  if (!found?.actor || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('clock.title')}</h1>
        <p>{t('clock.staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('clock.backToFloor')}
        </Link>
      </section>
    );
  const { venue, actor } = found;
  const timeZone = ctx.timeZone || 'UTC';
  const manager = actor.role === 'owner' || actor.role === 'manager';
  const month = monthOf(searchParams.month, todayIn(timeZone));
  const [hours, onShift, me] = await Promise.all([
    hoursOf(ctx.db, venue.id, month, manager, actor.staffId),
    onShiftNow(ctx.db, venue.id),
    actor.staffId === null ? null : openEntryOf(ctx.db, venue.id, actor.staffId),
  ]);
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={venue.id}
        timeZone={ctx.timeZone}
        t={t}
        role={actor.role}
        current="/clock"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('clock.title')} · {venue.name}
      </h1>
      <ClockView
        key={month}
        month={month}
        thisMonth={todayIn(timeZone).slice(0, 7)}
        initialHours={hours}
        initialClock={{ me, onShift }}
        canClock={actor.staffId !== null}
        manager={manager}
        timeZone={timeZone}
      />
    </div>
  );
}
