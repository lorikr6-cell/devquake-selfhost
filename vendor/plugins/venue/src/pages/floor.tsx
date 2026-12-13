import { cookies } from 'next/headers';
import { requestCount } from '../lib/booking-data';
import { todayIn } from '../lib/dates';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { FloorView } from '../components/floor-view';
import { TabletStaff } from '../components/tablet-staff';
import { localeOf, translator } from '../i18n';
import { openCalls } from '../lib/calls';
import { waitingOrders } from '../lib/guest-orders';
import { listTables, staffList, withBillTotals } from '../lib/floor';
import { floorActor } from '../lib/floor-api';
import { TABLET_COOKIE } from '../lib/secure';
import { recentTips } from '../lib/tip-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('nav.floor'), robots: { index: false } };
}

/**
 * The floor: the owner (signed in) or the staff member on an enabled tablet (/tablet opens the
 * same page without a DevQuake account). Nobody else sees it.
 */
export default async function Floor({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  // Diagnostics (0.35.1): production hides a server error behind a generic page, so a failure is shown here
  // with its stage. Before we know who is asking only the error's name is shown; after, its message too.
  const fail = (stage: string, err: unknown, staff: boolean) => {
    console.error(`[venue] floor failed at ${stage}:`, err);
    const e = err instanceof Error ? err : new Error(String(err));
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('floor.title')}</h1>
        <p>{t('errors.unavailable')}</p>
        <pre className="overflow-x-auto rounded-md bg-ink/5 p-3 text-xs whitespace-pre-wrap dark:bg-paper/10">
          {stage}: {e.name}
          {staff ? `: ${e.message}\n${(e.stack ?? '').split('\n').slice(1, 4).join('\n')}` : ''}
        </pre>
      </section>
    );
  };
  let found;
  try {
    found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  } catch (err) {
    return fail('sign-in', err, false);
  }
  if (!found || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('floor.title')}</h1>
        <p>{t('floor.notTablet')}</p>
      </section>
    );
  if (!found.actor)
    return (
      <section className="space-y-4">
        <h1 className="font-display text-3xl font-bold">{found.venue.name}</h1>
        <TabletStaff staff={await staffList(ctx.db, found.venue.id)} />
      </section>
    );
  let loaded;
  try {
    loaded = await Promise.all([
      listTables(ctx.db, found.venue.id).then((t) => withBillTotals(ctx.db!, found.venue, t)),
      openCalls(ctx.db, found.venue.id),
      waitingOrders(ctx.db, found.venue.id),
      requestCount(ctx.db, found.venue.id, todayIn(ctx.timeZone || 'UTC')),
      recentTips(ctx.db, found.venue.id),
    ]);
  } catch (err) {
    return fail('data', err, true);
  }
  const [tables, calls, orders, requests, tips] = loaded;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">
        {t('floor.title')} · {found.venue.name}
      </h1>
      <FloorView
        initial={tables.map((x) => ({
          ...x,
          bill: x.bill
            ? {
                id: x.bill.id,
                code: x.bill.code,
                openedBy: x.bill.openedBy,
                waiterName: x.bill.waiterName,
                pending: x.bill.pending,
                ready: x.bill.ready,
                gross: x.bill.gross,
              }
            : null,
        }))}
        initialCalls={calls}
        initialOrders={orders}
        initialRequests={requests}
        initialTips={tips}
        currency={found.venue.currency}
        decimals={found.venue.decimals}
        actorName={found.actor.name}
        onTablet={found.tabletId !== null}
        canBook={['owner', 'manager', 'waiter'].includes(found.actor.role)}
        canClose={found.actor.role === 'owner' || found.actor.role === 'manager'}
      />
    </div>
  );
}
