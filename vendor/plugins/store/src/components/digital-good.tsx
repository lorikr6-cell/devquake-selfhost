import { QuakeCoin, cn, localizePath, type Locale } from '@devquake/ui';
import { translator } from '../i18n';
import { S } from './shop-style';
import { QuakesPrice, quakesHost } from './quakes';

/**
 * The buy block of a digital good (an app of DevQuake): its price in Quakes, the member's balance, a
 * link to use it, and for a paid one a link to give it to someone (the gift is made on DevQuake itself,
 * signed in, because it spends the giver's Quakes).
 */
export function DigitalGood({
  name,
  linkUrl,
  cost,
  quakes,
  appId,
  backUrl,
  locale,
}: {
  name: string;
  linkUrl: string;
  /** Price in Quakes (0 or null: free). */
  cost: number | null;
  /** The signed-in member's balance, when known. */
  quakes: number | undefined;
  /** The DevQuake app this good is (its subdomain), when it is one: the gift link needs it. */
  appId: string | null;
  /** This product's page, where the gift page sends the giver back. */
  backUrl: string;
  locale: Locale;
}) {
  const t = translator(locale, 'shop');
  const host = quakesHost();
  const paid = (cost ?? 0) > 0;
  const missing = paid && quakes !== undefined ? Math.max(0, (cost ?? 0) - quakes) : 0;
  const giveUrl =
    host && paid && appId
      ? `${host}${localizePath(`/give/${appId}`, locale)}?back=${encodeURIComponent(backUrl)}`
      : null;
  return (
    <section className={cn('space-y-4 p-5', S.card)} aria-label={t('digitalGood')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <QuakesPrice cost={cost ?? 0} locale={locale} size={30} className="text-2xl" />
        {quakes !== undefined ? (
          <span className={cn('inline-flex items-center gap-1.5 text-sm', S.muted)}>
            <QuakeCoin size={18} /> {t('yourQuakes')}: <strong>{quakes}</strong>
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {giveUrl && missing === 0 && quakes !== undefined ? (
          <a href={giveUrl} className={S.button}>
            {t('order')}
          </a>
        ) : giveUrl ? (
          <button type="button" disabled aria-disabled="true" className={S.button}>
            {t('order')}
          </button>
        ) : null}
        <a href={linkUrl} rel="noopener" className={giveUrl ? S.buttonSecondary : S.button}>
          {paid ? t('useIt') : t('openFree', { name })}
        </a>
      </div>
      {giveUrl ? (
        <p className={cn('text-sm', S.muted)}>
          {t('giveHint', { count: cost ?? 0, name })}
          {quakes === undefined ? ` ${t('giveSignIn')}` : ''}
          {missing > 0 ? ` ${t('giveMissing', { missing })}` : ''}
        </p>
      ) : null}
    </section>
  );
}
