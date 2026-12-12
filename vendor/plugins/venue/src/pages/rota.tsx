import { cookies } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { RotaView } from '../components/rota-view';
import { localeOf, translator } from '../i18n';
import { rotaOf } from '../api/floor-rota';
import { todayIn } from '../lib/dates';
import { floorActor } from '../lib/floor-api';
import { weekOf } from '../lib/rota';
import { TABLET_COOKIE } from '../lib/secure';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('rota.nav'), robots: { index: false } };
}

/** The weekly rota: planned shifts for the staff on the venue's tablet and the owner (managers plan). */
export default async function Rota({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  if (!found?.actor || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('rota.title')}</h1>
        <p>{t('rota.staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('rota.backToFloor')}
        </Link>
      </section>
    );
  const { venue, actor } = found;
  const today = todayIn(ctx.timeZone || 'UTC');
  const manager = actor.role === 'owner' || actor.role === 'manager';
  const monday = weekOf(searchParams.week, today);
  const initial = await rotaOf(ctx.db, venue.id, monday, manager);
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={venue.id}
        timeZone={ctx.timeZone}
        t={t}
        role={actor.role}
        current="/rota"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('rota.title')} · {venue.name}
      </h1>
      <RotaView
        key={monday}
        thisWeek={weekOf(today, today)}
        initial={initial}
        manager={manager}
        myStaffId={actor.staffId}
      />
    </div>
  );
}
