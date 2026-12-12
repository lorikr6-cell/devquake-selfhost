import { cookies } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { FloorNav } from '../components/floor-nav';
import { GiftCardsView } from '../components/gift-cards-view';
import { localeOf, translator } from '../i18n';
import { floorActor } from '../lib/floor-api';
import { listCards } from '../lib/gift-data';
import { TABLET_COOKIE } from '../lib/secure';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('gift.nav'), robots: { index: false } };
}

/** Gift cards: sold at the till by the owner, managers and waiters; managers see and cancel them. */
export default async function GiftCards({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const allowed = found?.actor && found.actor.role !== 'kitchen' && found.actor.role !== 'bar';
  if (!found?.actor || !allowed || !ctx.db)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('gift.title')}</h1>
        <p>{t('gift.staffOnly')}</p>
        <Link href="/floor" className={navButton}>
          ← {t('gift.backToFloor')}
        </Link>
      </section>
    );
  const { venue, actor } = found;
  const manager = actor.role === 'owner' || actor.role === 'manager';
  const cards = manager ? await listCards(ctx.db, venue.id) : [];
  return (
    <div className="space-y-6">
      <FloorNav
        db={ctx.db}
        venueId={venue.id}
        timeZone={ctx.timeZone}
        t={t}
        role={actor.role}
        current="/gift-cards"
        floorHref={found.tabletId !== null ? '/tablet' : '/floor'}
      />
      <h1 className="font-display text-3xl font-bold">
        {t('gift.title')} · {venue.name}
      </h1>
      <GiftCardsView
        initial={cards}
        manager={manager}
        currency={venue.currency}
        decimals={venue.decimals}
        timeZone={ctx.timeZone || 'UTC'}
      />
    </div>
  );
}
