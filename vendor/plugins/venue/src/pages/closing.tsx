import { cookies } from 'next/headers';
import { navButton } from '../lib/ui-classes';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { ClosingView } from '../components/closing-view';
import { localeOf, translator } from '../i18n';
import { dayReport, recentClosings } from '../lib/closing-data';
import { isIsoDate, todayIn } from '../lib/dates';
import { floorActor } from '../lib/floor-api';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('closing.nav'), robots: { index: false } };
}

/**
 * The daily closing: the day's takings by payment and VAT rate, the cash counted against what
 * should be in the drawer. For the owner (signed in) and a manager on an enabled tablet.
 */
export default async function Closing({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const allowed = found?.actor && (found.actor.role === 'owner' || found.actor.role === 'manager');
  if (!found || !ctx.db || !allowed)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('closing.title')}</h1>
        <p>{t('closing.managersOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('closing.backToFloor')}
        </Link>
      </section>
    );
  const today = todayIn(ctx.timeZone || 'UTC');
  const raw = typeof searchParams.day === 'string' ? searchParams.day : '';
  const day = isIsoDate(raw) && raw <= today ? raw : today;
  const [report, recent] = await Promise.all([
    dayReport(ctx.db, found.venue.id, day, ctx.timeZone || 'UTC'),
    recentClosings(ctx.db, found.venue.id),
  ]);
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={found.venue.id}
        timeZone={ctx.timeZone}
        t={t}
        role={found.actor!.role}
        current="/closing"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('closing.title')} · {found.venue.name}
      </h1>
      <ClosingView
        key={day}
        today={today}
        initial={{
          report: { ...report, closing: report.closing && serial(report.closing) },
          recent: recent.map(serial),
        }}
        currency={found.venue.currency}
        decimals={found.venue.decimals}
        timeZone={ctx.timeZone || 'UTC'}
      />
    </div>
  );
}

/** A closing with its time as text, for the client component. */
function serial<T extends { closedAt: Date }>(c: T) {
  return { ...c, closedAt: c.closedAt.toISOString() };
}
