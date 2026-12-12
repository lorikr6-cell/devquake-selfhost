import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { SettingsNav } from '../components/settings-nav';
import { VipSupportForm } from '../components/vip-support-form';
import { localeOf, translator } from '../i18n';
import { ownVenue } from '../lib/page';
import { isVip } from '../lib/vip';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('vip.title'), robots: { index: false } };
}

/**
 * The VIP support page (the owner's, website only): a venue the DevQuake owner has marked as VIP (the admin
 * setting `vipVenues`) sends issues and requests through the platform's feedback system. Everyone else sees how
 * a venue becomes VIP. Never in the native apps: nothing is unlocked there for a payment.
 */
export default async function Support({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  // Only DevQuake's own server has the feedback system and the admin settings (the self-hosted app has neither).
  if (!ctx.settings) return <p>{t('errors.notFound')}</p>;
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue } = own;
  const vip = isVip(await ctx.settings?.value('vipVenues').catch(() => null), venue.slug);
  return (
    <section className="space-y-5">
      <SettingsNav t={t} current="/support" />
      <h1 className="font-display text-3xl font-bold">{t('vip.title')}</h1>
      {vip ? (
        <>
          <p className="text-ink/80 dark:text-paper/80">{t('vip.intro')}</p>
          <VipSupportForm venueName={venue.name} />
        </>
      ) : (
        <>
          <p>{t('vip.notVip')}</p>
          <p>
            <Link href="/settings" className={navButton}>
              {t('vip.toSettings')}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}
