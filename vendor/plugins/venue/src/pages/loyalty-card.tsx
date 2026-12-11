import type { PluginPageProps } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { venueBySlug } from '../lib/data';
import { cleanCardCode, showCardCode } from '../lib/loyalty';
import { cardByCode, cardStatus, loyaltyOf } from '../lib/loyalty-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return {
    title: translator(localeOf(ctx), 'loyalty')('guestTitle'),
    robots: { index: false, follow: false },
  };
}

/** The guest's stamp card (/l/:slug/:code, an open route): only the code's stamps, nothing else. */
export default async function LoyaltyCardPage({ ctx, params }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'loyalty');
  const code = cleanCardCode(params.code);
  const venue =
    ctx.db && code ? await venueBySlug(ctx.db, params.slug ?? '').catch(() => null) : null;
  const settings = venue && ctx.db ? await loyaltyOf(ctx.db, venue.id).catch(() => null) : null;
  const card =
    venue && code && settings?.on && ctx.db ? await cardByCode(ctx.db, venue.id, code) : null;
  if (!venue || !settings || !card)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('guestTitle')}</h1>
        <p>{t('guestGone')}</p>
      </section>
    );
  const status = cardStatus(card, settings);
  return (
    <section className="mx-auto max-w-md space-y-4 text-center">
      <h1 className="font-display text-3xl font-bold">{venue.name}</h1>
      <p className="font-semibold">{t('guestTitle')}</p>
      <p className="font-mono text-2xl tracking-wider">{showCardCode(card.code)}</p>
      <div
        className="flex flex-wrap justify-center gap-2"
        role="img"
        aria-label={t('guestStamps', { stamps: status.stamps, needed: status.needed })}
      >
        {Array.from({ length: Math.max(status.needed, status.stamps) }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-lg ${i < status.stamps ? 'border-quake bg-quake text-white' : 'border-ink/30 dark:border-paper/30'}`}
          >
            {i < status.stamps ? '✓' : ''}
          </span>
        ))}
      </div>
      <p>{t('guestStamps', { stamps: status.stamps, needed: status.needed })}</p>
      <p className="font-semibold">
        {status.ready
          ? t('guestReady', { reward: settings.reward })
          : t('guestMissing', { missing: status.missing, reward: settings.reward })}
      </p>
      <p className="text-sm opacity-70">{t('guestNote')}</p>
    </section>
  );
}
