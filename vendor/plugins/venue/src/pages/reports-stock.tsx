import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, formatDateTime, localDateTimeToUtc } from '@devquake/ui';
import { MonthNav, ReportTabs } from '../components/report-tabs';
import { PriceForm, ReportTools, type ExportTable } from '../components/report-tools';
import { localeOf, translator } from '../i18n';
import { monthOf, monthRange, shiftMonth } from '../lib/clock';
import { todayIn } from '../lib/dates';
import { menuOf } from '../lib/data';
import { formatMinor } from '../lib/model';
import { ownVenue } from '../lib/page';
import { availability, priceUnit, worthOf } from '../lib/reports';
import { purchasesOf, unitCosts, usedBetween } from '../lib/reports-data';
import { ingredientsOf, shortNow } from '../lib/stock';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('rep.stock'), robots: { index: false } };
}

/**
 * The owner's ingredient report: what is in stock and whether it is enough, what it is worth, what was used and
 * bought in a month and the money invested. Prices are typed here. Searchable (?q=), exportable and printable.
 */
export default async function StockReport({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale);
  const tr = translator(locale, 'rep');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const tz = ctx.timeZone || 'UTC';
  const today = todayIn(tz);
  const month = monthOf(searchParams.month, today);
  const { from } = monthRange(month);
  const q = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 60) : '';
  const found = (name: string) => !q || name.toLowerCase().includes(q.toLowerCase());
  const at = (day: string) =>
    localDateTimeToUtc(`${day}T00:00`, tz) ?? new Date(`${day}T00:00:00Z`);
  const [start, end] = [at(from), at(`${shiftMonth(month, 1)}-01`)];
  const [all, costs, purchases, used, short, menu] = await Promise.all([
    ingredientsOf(db, venue.id),
    unitCosts(db, venue.id),
    purchasesOf(db, venue.id),
    usedBetween(db, venue.id, start, end),
    shortNow(db, venue.id),
    menuOf(db, venue.id),
  ]);
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  const amount = (n: number) =>
    new Intl.NumberFormat(LOCALE_TAGS[locale], { maximumFractionDigits: 3 }).format(n);
  const inMonth = purchases.filter((p) => new Date(p.at) >= start && new Date(p.at) < end);
  const sumOf = (list: typeof purchases) => list.reduce((a, p) => a + (p.amount ?? 0), 0);
  const rows = all
    .filter((i) => found(i.name))
    .map((i) => {
      const cost = costs?.get(i.id) ?? null;
      const { per, factor } = priceUnit(i.unit);
      const price = cost === null ? null : Math.round(cost * factor);
      return {
        ...i,
        per,
        price,
        state: availability(i),
        value: worthOf(i.stock, cost),
        used: used.get(i.id) ?? 0,
        bought: inMonth.filter((p) => p.name === i.name).reduce((a, p) => a + p.qty, 0),
      };
    });
  const value = all.reduce((a, i) => a + (worthOf(i.stock, costs?.get(i.id) ?? null) ?? 0), 0);
  const without = all.filter((i) => !costs?.has(i.id)).length;
  const dishes = menu.items.filter((i) => short.has(i.id)).map((i) => i.name);
  const totals = [
    [tr('ingredients'), String(all.length)],
    [tr('out'), String(all.filter((i) => availability(i) === 'out').length)],
    [tr('low'), String(all.filter((i) => availability(i) === 'low').length)],
    [tr('stockValue'), money(value)],
    [tr('investedMonth'), money(sumOf(inMonth))],
    [tr('investedAll'), money(sumOf(purchases))],
  ] as const;
  const monthName = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${from}T00:00:00Z`));
  const priceText = (price: number | null) =>
    price === null ? '' : formatMinor(price, venue.decimals);
  const tables: ExportTable[] = [
    { title: `${tr('stock')} ${month}`, rows: totals.map((r) => [...r]) },
    {
      title: tr('ingredients'),
      rows: [
        [
          tr('ingredient'),
          tr('inStock'),
          tr('daily'),
          tr('weekly'),
          tr('status'),
          `${tr('priceHead')} (${venue.currency})`,
          `${tr('value')} (${venue.currency})`,
          tr('used'),
          tr('bought'),
        ],
        ...rows.map((r) => [
          r.name,
          `${r.stock} ${r.unit}`,
          r.dailyTarget,
          r.weeklyTarget,
          tr(r.state),
          r.price === null ? '' : `${priceText(r.price)} / ${r.per}`,
          priceText(r.value),
          r.used,
          r.bought,
        ]),
      ],
    },
    {
      title: tr('deliveries'),
      rows: [
        [tr('date'), tr('ingredient'), tr('quantity'), `${tr('cost')} (${venue.currency})`],
        ...inMonth.map((p) => [
          formatDateTime(p.at, tz, 'date', locale),
          p.name,
          `${p.qty} ${p.unit}`,
          priceText(p.amount),
        ]),
      ],
    },
  ];
  const tone = { out: 'text-red-700 font-medium', low: 'text-amber-700 font-medium', ok: '' };
  return (
    <div className="report-sheet space-y-6">
      <ReportTabs t={tr} current="/reports/stock" month={month} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">
          {tr('stock')} · {monthName}
        </h1>
        <ReportTools filename={`ingredients-${month}.csv`} tables={tables} />
      </header>
      <MonthNav t={t} path="/reports/stock" month={month} current={today.slice(0, 7)} />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {totals.map(([label, v]) => (
          <div key={label} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
            <p className="text-xs text-ink/60 dark:text-paper/60">{label}</p>
            <p className="text-lg font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </section>
      {without > 0 ? (
        <p className="text-sm print:hidden">{tr('withoutPrice', { count: without })}</p>
      ) : null}
      <p className="text-xs text-ink/60 dark:text-paper/60">{tr('stockHint')}</p>
      <section className="space-y-2">
        <h2 className="font-semibold">{tr('ingredients')}</h2>
        <form className="flex flex-wrap gap-2 print:hidden">
          <input type="hidden" name="month" value={month} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={tr('searchIngredient')}
            aria-label={tr('searchIngredient')}
            className="w-full max-w-sm rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
          />
          <button type="submit" className="rounded-md bg-quake px-4 py-2 font-medium text-white">
            {tr('search')}
          </button>
        </form>
        {rows.length ? (
          <ul className="divide-y divide-ink/10 text-sm dark:divide-paper/10">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <span className="font-medium">{r.name}</span>
                <span className="tabular-nums">
                  {tr('inStock')}: {amount(r.stock)} {r.unit}
                </span>
                <span className={tone[r.state]}>{tr(r.state)}</span>
                <span className="text-ink/60 dark:text-paper/60">
                  {tr('used')}: {amount(r.used)} {r.unit} · {tr('bought')}: {amount(r.bought)}{' '}
                  {r.unit}
                </span>
                <span className="ml-auto flex flex-wrap items-center gap-3">
                  <span className="tabular-nums">
                    {tr('value')}: {r.value === null ? tr('noPrice') : money(r.value)}
                  </span>
                  <span className="hidden tabular-nums print:inline">
                    {r.price === null ? '' : `${money(r.price)} / ${r.per}`}
                  </span>
                  <PriceForm
                    id={r.id}
                    initial={priceText(r.price)}
                    label={`${r.name}: ${tr('price', { unit: r.per })}`}
                  />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{tr('none')}</p>
        )}
      </section>
      <section className="space-y-1">
        <h2 className="font-semibold">{tr('unavailableDishes')}</h2>
        <p className="text-sm">{dishes.length ? dishes.join(', ') : tr('allAvailable')}</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-semibold">{tr('deliveries')}</h2>
        {inMonth.length ? (
          <ul className="space-y-1 text-sm">
            {inMonth.map((p, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-3">
                <span>
                  {formatDateTime(p.at, tz, 'date', locale)} · {amount(p.qty)} {p.unit} {p.name}
                </span>
                <span className="tabular-nums">
                  {p.amount === null
                    ? tr('noPrice')
                    : `${money(p.amount)}${p.estimated ? ` (${tr('estimated')})` : ''}`}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{tr('none')}</p>
        )}
      </section>
    </div>
  );
}
