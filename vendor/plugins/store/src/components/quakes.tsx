import { cache } from 'react';
import type { PluginContext } from '@devquake/plugin-sdk';
import { QuakeCoin, QuakesAmount, cn, localizePath, type Locale } from '@devquake/ui';
import { translator } from '../i18n';
import { S } from './shop-style';

// Quakes are DevQuake's own currency (ADR 0012): digital goods are priced in them, a signed-in member's
// balance shows in the shop's header, and the shop reminds visitors how to get them. Only meaningful on
// DevQuake's own host (a standalone shop has no wallet), so every piece hides without the host's address.

const state = cache(() => ({ hostUrl: null as string | null }));

/** Remembers DevQuake's address for this request (the shop's frame and pages read it). */
export function prepareQuakes(ctx: PluginContext): void {
  state().hostUrl = ctx.hostUrl || null;
}

/** DevQuake's address, when known. */
export const quakesHost = () => state().hostUrl;

/** Every new account starts with this many Quakes (host `NPS_START`). */
const QUAKES_START = 3;

/** A digital good is a product that sends visitors to where it lives. */
export const isDigital = (p: { linkUrl: string | null }) => p.linkUrl !== null;

/** The price of a digital good: the coin and the number, or "Free". */
export function QuakesPrice({
  cost,
  locale,
  className,
  size = 20,
}: {
  cost: number;
  locale: Locale;
  className?: string;
  size?: number;
}) {
  const t = translator(locale, 'shop');
  return (
    <QuakesAmount
      amount={cost}
      freeLabel={t('free')}
      size={size}
      className={cn('font-semibold', className)}
    />
  );
}

/** The signed-in member's balance, in the shop's header (a link to their points). */
export function QuakesBadge({ count, locale }: { count: number; locale: Locale }) {
  const host = state().hostUrl;
  const t = translator(locale, 'shop');
  const inner = <QuakesAmount amount={count} size={18} />;
  const cls = cn(S.buttonSecondary, 'gap-1.5 px-3 font-semibold');
  return host ? (
    <a
      href={`${host}${localizePath('/account/points', locale)}`}
      className={cls}
      title={t('yourQuakes')}
      aria-label={`${t('yourQuakes')}: ${count}`}
    >
      {inner}
    </a>
  ) : (
    <span className={cls} title={t('yourQuakes')}>
      {inner}
    </span>
  );
}

/** How to get Quakes, so visitors are reminded (the same ways the account's points page explains). */
export function QuakesInfo({ locale, className }: { locale: Locale; className?: string }) {
  const host = state().hostUrl;
  if (!host) return null;
  const t = translator(locale, 'shop');
  const points = `${host}${localizePath('/account/points', locale)}`;
  const invite = `${host}${localizePath('/account/invite', locale)}`;
  return (
    <aside aria-labelledby="quakes-info" className={cn('space-y-3 text-sm', S.panel, className)}>
      <h2
        id="quakes-info"
        className={cn('flex items-center gap-2 text-lg font-semibold', S.heading)}
      >
        <QuakeCoin size={26} />
        {t('earnTitle')}
      </h2>
      <p>{t('earnIntro')}</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>{t('earnStart', { count: QUAKES_START })}</li>
        <li>{t('earnInvite')}</li>
        <li>{t('earnBirthday')}</li>
        <li>{t('earnBack')}</li>
      </ul>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <a href={invite} className="font-medium underline">
          {t('earnInviteLink')}
        </a>
        <a href={points} className="font-medium underline">
          {t('earnLink')}
        </a>
      </p>
    </aside>
  );
}

/** The DevQuake app a digital good's link points to (its subdomain id), or null for any other link. */
export function appIdOf(linkUrl: string, hostUrl: string): string | null {
  try {
    const link = new URL(linkUrl).hostname;
    const root = new URL(hostUrl).hostname;
    return link.endsWith(`.${root}`) ? link.slice(0, -(root.length + 1)) || null : null;
  } catch {
    return null;
  }
}
