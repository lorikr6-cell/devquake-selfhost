import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link, formatDateTime } from '@devquake/ui';
import { localeOf, translator } from '../i18n';
import { formatMinor } from '../lib/model';
import { ownVenue } from '../lib/page';
import { onlinePaymentsOf } from '../lib/stripe-data';
import { takeawayRefunds } from '../lib/takeaway-pay-data';
import { navButton } from '../lib/ui-classes';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx), 'cardpay')('onlineTitle'), robots: { index: false } };
}

/**
 * The venue's recent online card payments (the owner's): the last 60 whole bills, shares, items and tips with the
 * time, the table, the amount and Stripe's reference, to match with the Stripe dashboard; searchable (?q=).
 */
export default async function OnlinePayments({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale, 'cardpay');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const q =
    typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 60).toLowerCase() : '';
  const kindText = (k: string) =>
    t(
      k === 'refund'
        ? 'kindRefund'
        : k === 'share'
          ? 'kindShare'
          : k === 'items'
            ? 'kindItems'
            : k === 'tip'
              ? 'kindTip'
              : 'kindBill',
    );
  // Takeaway money to give back comes first: it needs doing.
  const all = [
    ...(await takeawayRefunds(db, venue.id)).map((r) => ({
      kind: 'refund',
      at: r.at,
      tableName: null,
      amountMinor: r.amountMinor,
      sessionId: r.sessionId,
    })),
    ...(await onlinePaymentsOf(db, venue.id)).map((p) => ({
      ...p,
      tableName: p.takeaway
        ? translator(locale, 'takeaway')(p.takeaway === 'delivery' ? 'kindDelivery' : 'kindPickup')
        : p.tableName,
    })),
  ];
  const refundText = (p: (typeof all)[number]) => {
    if (!('refund' in p) || !p.refund) return '';
    const word = t(p.refund === 'due' ? 'onlineToRefund' : 'onlineRefunded');
    return p.refundedMinor
      ? `${word}: ${formatMinor(p.refundedMinor, venue.decimals)} ${venue.currency}`
      : word;
  };
  const shown = all.filter(
    (p) =>
      !q ||
      (p.tableName ?? '').toLowerCase().includes(q) ||
      kindText(p.kind).toLowerCase().includes(q) ||
      refundText(p).toLowerCase().includes(q) ||
      (p.sessionId ?? '').toLowerCase().includes(q),
  );
  const tz = ctx.timeZone || 'UTC';
  return (
    <section className="space-y-4">
      <h1 className="font-display text-3xl font-bold">{t('onlineTitle')}</h1>
      <p className="text-ink/80 dark:text-paper/80">{t('onlineHint')}</p>
      <form className="flex flex-wrap gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={t('onlineSearch')}
          aria-label={t('onlineSearch')}
          className="w-full max-w-sm rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
        />
        <button type="submit" className="rounded-md bg-quake px-4 py-2 font-medium text-white">
          {t('onlineSearchButton')}
        </button>
      </form>
      {shown.length === 0 ? (
        <p className="text-ink/60 dark:text-paper/60">{t('onlineNone')}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((p, i) => (
            <li
              key={i}
              className={`rounded-lg border p-3 ${
                p.kind === 'refund' ? 'border-red-700' : 'border-ink/10 dark:border-paper/10'
              }`}
            >
              <p className="font-semibold">
                {kindText(p.kind)} · {formatMinor(p.amountMinor, venue.decimals)} {venue.currency}
              </p>
              <p className="text-sm text-ink/70 dark:text-paper/70">
                {p.tableName ? `${p.tableName} · ` : ''}
                {formatDateTime(p.at, tz, 'datetime', locale)}
              </p>
              {refundText(p) ? (
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  ↩️ {refundText(p)}
                </p>
              ) : null}
              {p.sessionId ? (
                <p className="break-all text-xs text-ink/60 dark:text-paper/60">
                  {t('onlineRef')}: {p.sessionId}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link href="/reports" className={navButton}>
          {translator(locale)('nav.reports')}
        </Link>
      </p>
    </section>
  );
}
