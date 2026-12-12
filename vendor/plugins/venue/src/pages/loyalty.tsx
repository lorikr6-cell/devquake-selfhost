import { cookies } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { LoyaltyView } from '../components/loyalty-view';
import { localeOf, translator } from '../i18n';
import { floorActor } from '../lib/floor-api';
import { cardByCode, listCards, loyaltyOf } from '../lib/loyalty-data';
import { cleanCardCode } from '../lib/loyalty';
import { TABLET_COOKIE } from '../lib/secure';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'loyalty')('nav'), robots: { index: false } };
}

/** Loyalty cards: new cards, looking one up and giving the reward (owner, managers, waiters); managers see the list. */
export default async function Loyalty({ ctx, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'loyalty');
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const allowed = found?.actor && found.actor.role !== 'kitchen' && found.actor.role !== 'bar';
  if (!found?.actor || !allowed || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('title')}</h1>
        <p>{t('staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('backToFloor')}
        </Link>
      </section>
    );
  const { venue, actor } = found;
  const tRoot = translator(localeOf(ctx));
  const settings = await loyaltyOf(ctx.db, venue.id).catch(() => null);
  const manager = actor.role === 'owner' || actor.role === 'manager';
  const wanted = cleanCardCode(searchParams.code);
  const [cards, start] = await Promise.all([
    settings?.on && manager ? listCards(ctx.db, venue.id) : [],
    settings?.on && wanted ? cardByCode(ctx.db, venue.id, wanted) : null,
  ]);
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={venue.id}
        timeZone={ctx.timeZone}
        t={tRoot}
        role={actor.role}
        current="/loyalty"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('title')} · {venue.name}
      </h1>
      {settings?.on ? (
        <LoyaltyView
          initial={cards}
          start={start}
          manager={manager}
          needed={settings.stamps}
          reward={settings.reward}
          slug={venue.slug}
          timeZone={ctx.timeZone || 'UTC'}
        />
      ) : (
        <p>
          {t('off')}{' '}
          {actor.role === 'owner' ? (
            <Link href="/settings" className="underline">
              {t('offOwner')}
            </Link>
          ) : null}
        </p>
      )}
    </div>
  );
}
