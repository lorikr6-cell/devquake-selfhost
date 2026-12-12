import { cookies } from 'next/headers';
import { navButton } from '../lib/ui-classes';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { HygieneView } from '../components/hygiene-view';
import { localeOf, translator } from '../i18n';
import { isIsoDate, todayIn } from '../lib/dates';
import { floorActor } from '../lib/floor-api';
import { checksOfDay, listPoints } from '../lib/haccp-data';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('hygiene.nav'), robots: { index: false } };
}

/** The hygiene logs: temperatures, cleaning and deliveries, for the staff on the venue's tablet. */
export default async function Hygiene({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  if (!found?.actor || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('hygiene.title')}</h1>
        <p>{t('hygiene.staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('hygiene.backToFloor')}
        </Link>
      </section>
    );
  const today = todayIn(ctx.timeZone || 'UTC');
  const raw = typeof searchParams.day === 'string' ? searchParams.day : '';
  const day = isIsoDate(raw) && raw <= today ? raw : today;
  const [points, checks] = await Promise.all([
    listPoints(ctx.db, found.venue.id),
    checksOfDay(ctx.db, found.venue.id, day),
  ]);
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={found.venue.id}
        timeZone={ctx.timeZone}
        t={t}
        role={found.actor.role}
        current="/hygiene"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('hygiene.title')} · {found.venue.name}
      </h1>
      <HygieneView
        key={day}
        day={day}
        today={today}
        initial={{ points, checks }}
        manager={found.actor.role === 'owner' || found.actor.role === 'manager'}
        timeZone={ctx.timeZone || 'UTC'}
      />
    </div>
  );
}
