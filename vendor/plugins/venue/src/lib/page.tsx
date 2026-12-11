import type { PluginContext } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { cookies } from 'next/headers';
import { localeOf, translator } from '../i18n';
import { floorActor, type FloorActor } from './floor-api';
import { TABLET_COOKIE } from './secure';
import { navButton } from './ui-classes';
import { venueOfOwner, type Venue } from './data';

/**
 * The admin pages' gate (ADR 0080): the signed-in member's own venue, or what to show instead
 * (sign in, the database missing, no venue yet). Nobody else's venue is ever loaded here.
 */
export async function ownVenue(
  ctx: PluginContext,
): Promise<{ venue: Venue; db: NonNullable<PluginContext['db']> } | { blocked: React.ReactNode }> {
  const t = translator(localeOf(ctx));
  if (!ctx.user)
    return {
      blocked: (
        <section className="space-y-3">
          <h1 className="font-display text-3xl font-bold">{t('signIn.title')}</h1>
          <p>{t('signIn.body')}</p>
          <a href={`${ctx.hostUrl}/#account`} className="font-medium text-quake underline">
            {t('signIn.link')}
          </a>
        </section>
      ),
    };
  if (!ctx.db) return { blocked: <p>{t('errors.unavailable')}</p> };
  const venue = await venueOfOwner(ctx.db, ctx.user.id);
  if (!venue)
    return {
      blocked: (
        <p>
          {t('home.noVenueYet')}{' '}
          <Link href="/" className="font-medium text-quake underline">
            {t('home.setUp')}
          </Link>
        </p>
      ),
    };
  return { venue, db: ctx.db };
}

/**
 * The gate of the pages managers share with the owner (stock, suppliers): the owner signed in, or a manager on an
 * enabled tablet. Anyone else gets the managers-only notice.
 */
export async function managerVenue(
  ctx: PluginContext,
): Promise<
  | { venue: Venue; db: NonNullable<PluginContext['db']>; actor: FloorActor; owner: boolean }
  | { blocked: React.ReactNode }
> {
  const t = translator(localeOf(ctx));
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const actor = found?.actor;
  if (!found || !ctx.db || !actor || (actor.role !== 'owner' && actor.role !== 'manager'))
    return {
      blocked: (
        <section className="space-y-3">
          <p>{t('errors.notManager')}</p>
          <Link href="/floor" className={navButton}>
            ← {t('closing.backToFloor')}
          </Link>
        </section>
      ),
    };
  return { venue: found.venue, db: ctx.db, actor, owner: actor.role === 'owner' };
}
