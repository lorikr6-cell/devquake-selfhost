import { cookies } from 'next/headers';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { formatDateTime } from '@devquake/ui';
import { PrintButton } from '../components/print-button';
import { localeOf, translator } from '../i18n';
import { addDays, isIsoDate, todayIn } from '../lib/dates';
import { floorActor } from '../lib/floor-api';
import { formatTemp } from '../lib/haccp';
import { checksBetween } from '../lib/haccp-data';
import { TABLET_COOKIE } from '../lib/secure';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('hygiene.printTitle'), robots: { index: false } };
}

/**
 * The inspector's printout: every check between two days (default: the last 30), oldest first,
 * with the value, the corrective action and who. For the owner and managers only.
 */
export default async function HygienePrint({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale);
  const found = await floorActor(ctx, (await cookies()).get(TABLET_COOKIE)?.value);
  const allowed = found?.actor && (found.actor.role === 'owner' || found.actor.role === 'manager');
  if (!found || !ctx.db || !allowed) return <p>{t('hygiene.managersOnly')}</p>;
  const today = todayIn(ctx.timeZone || 'UTC');
  const asDay = (v: unknown, fallback: string) => (isIsoDate(v) ? v : fallback);
  const to = asDay(searchParams.to, today);
  const from = asDay(searchParams.from, addDays(to, -29));
  const checks = await checksBetween(ctx.db, found.venue.id, from <= to ? from : to, to);
  const tz = ctx.timeZone || 'UTC';
  return (
    <div className="space-y-4">
      <style>{`@media print { header, footer, nav, .dq-tips, .no-print { display: none !important; } }`}</style>
      <h1 className="font-display text-2xl font-bold">
        {t('hygiene.printTitle')} · {found.venue.name}
      </h1>
      <form method="get" className="no-print flex flex-wrap items-end gap-2">
        <label className="text-sm font-medium">
          {t('hygiene.from')}
          <input
            type="date"
            name="from"
            defaultValue={from}
            max={today}
            className="block rounded-md border px-2 py-1"
          />
        </label>
        <label className="text-sm font-medium">
          {t('hygiene.to')}
          <input
            type="date"
            name="to"
            defaultValue={to}
            max={today}
            className="block rounded-md border px-2 py-1"
          />
        </label>
        <button type="submit" className="rounded-md border px-3 py-1.5 text-sm">
          {t('hygiene.show')}
        </button>
        <PrintButton primary label={t('hygiene.print')} />
      </form>
      <p className="text-sm">
        {from} – {to} · {t('hygiene.count', { count: checks.length })}
      </p>
      {checks.length ? (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-1 pr-2">{t('hygiene.colWhen')}</th>
              <th className="py-1 pr-2">{t('hygiene.colWhat')}</th>
              <th className="py-1 pr-2">{t('hygiene.colValue')}</th>
              <th className="py-1 pr-2">{t('hygiene.colResult')}</th>
              <th className="py-1 pr-2">{t('hygiene.colNote')}</th>
              <th className="py-1">{t('hygiene.colBy')}</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.id} className="border-b align-top">
                <td className="py-1 pr-2 whitespace-nowrap">
                  {formatDateTime(c.at, tz, 'datetime', locale)}
                </td>
                <td className="py-1 pr-2">
                  {t(`hygiene.kind.${c.kind}`)}: {c.name}
                </td>
                <td className="py-1 pr-2 whitespace-nowrap">
                  {c.valueTenths === null ? '—' : `${formatTemp(c.valueTenths)} °C`}
                </td>
                <td className="py-1 pr-2">
                  {c.ok ? t('hygiene.inOrder') : t('hygiene.notInOrder')}
                </td>
                <td className="py-1 pr-2">{c.note ?? ''}</td>
                <td className="py-1">{c.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>{t('hygiene.noChecks')}</p>
      )}
      <p className="hidden text-xs print:block">{t('hygiene.printedNote')}</p>
    </div>
  );
}
