import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { formatDateTime, Link } from '@devquake/ui';
import { plainQrSvg } from '@devquake/ui/qr';
import { TakeawayStatus } from '../components/takeaway-status';
import { localeOf, translator } from '../i18n';
import { venueById } from '../lib/data';
import { formatMinor } from '../lib/model';
import { secretKeyFrom } from '../lib/secret-box';
import { paidBy } from '../lib/takeaway';
import { takeawayByCode } from '../lib/takeaway-data';
import { onlinePayOf, takeawayCardOk } from '../lib/takeaway-pay-data';

export async function generateMetadata({ ctx }: PluginPageProps): Promise<Metadata> {
  return {
    title: translator(localeOf(ctx), 'takeaway')('pageTitle'),
    robots: { index: false, follow: false },
  };
}

/** The guest's own takeaway or delivery order (its random code is the key): what it is and where it stands. */
export default async function TakeawayGuest({ ctx, params, searchParams }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'takeaway');
  const code = params.code ?? '';
  const found =
    ctx.db && /^[a-zA-Z2-9]{12}$/.test(code)
      ? await takeawayByCode(ctx.db, code).catch(() => null)
      : null;
  const venue = found && ctx.db ? await venueById(ctx.db, found.venueId).catch(() => null) : null;
  if (!found || !venue)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('notFoundTitle')}</h1>
        <p>{t('notFoundBody')}</p>
      </section>
    );
  const { order } = found;
  const canPay =
    (await onlinePayOf(ctx.db!, venue.id)) !== 'off' &&
    (await takeawayCardOk(ctx.db!, venue, order.totalMinor, !!secretKeyFrom()));
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="font-display text-3xl font-bold">{venue.name}</h1>
      {searchParams.mail === 'sent' || searchParams.mail === 'failed' ? (
        <p
          role="status"
          className={`text-sm font-medium ${searchParams.mail === 'failed' ? 'text-red-700' : ''}`}
        >
          {t(searchParams.mail === 'sent' ? 'mailSent' : 'mailFailed')}
        </p>
      ) : null}
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <TakeawayStatus
          number={order.number}
          orderedAt={formatDateTime(
            order.createdAt,
            ctx.timeZone || 'UTC',
            'datetime',
            localeOf(ctx),
          )}
          // Staff scan it: it opens this order on their Takeaway screen.
          qrSvg={plainQrSvg(`${ctx.baseUrl}/scan/${code}`)}
          code={code}
          kind={order.kind}
          initial={order.status}
          initialEta={order.etaAt}
          timeZone={ctx.timeZone || 'UTC'}
          initialPaidBy={paidBy(order)}
          canPay={canPay}
          returned={searchParams.paid === '1'}
          initialReason={order.cancelReason ?? null}
          initialRemoved={order.removed ?? []}
          initialMoneyBack={order.moneyBack ?? null}
        />
        <p className="text-sm">
          {order.kind === 'delivery' ? '🛵' : '🛍️'}{' '}
          {t(order.kind === 'delivery' ? 'kindDelivery' : 'kindPickup')} · {order.name}
          {order.address ? ` · ${order.address}` : ''}
        </p>
        {order.wanted ? (
          <p className="text-sm font-medium">⏰ {t('wantedGuest', { time: order.wanted })}</p>
        ) : null}
        <ul className="text-sm">
          {order.lines.map((l, i) => (
            <li key={i}>
              {l.qty} × {l.name}
              {l.note ? <span className="opacity-70"> ({l.note})</span> : null}
            </li>
          ))}
        </ul>
        <p className="text-sm font-medium">{t('total', { amount: money(order.totalMinor) })}</p>
      </section>
      <p className="text-xs opacity-70">{t('keepLink')}</p>
      <p className="text-sm">
        <Link href={`/v/${venue.slug}`} className="text-quake underline">
          {t('backToVenue')}
        </Link>
      </p>
    </div>
  );
}
