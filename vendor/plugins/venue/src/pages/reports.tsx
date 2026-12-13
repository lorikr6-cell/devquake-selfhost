import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, Link, formatDateTime } from '@devquake/ui';
import { ReportTabs } from '../components/report-tabs';
import { ReportTools, type ExportTable } from '../components/report-tools';
import { formatHours, shiftMonth } from '../lib/clock';
import { hoursOf } from '../lib/clock-data';
import { addDaysUp, mondayOf, periodsOf, worthOf, type Period } from '../lib/reports';
import { purchasesOf, unitCosts } from '../lib/reports-data';
import { ingredientsOf } from '../lib/stock';
import { localeOf, translator } from '../i18n';
import { addDays, todayIn } from '../lib/dates';
import { salesDays, searchBills, topItems } from '../lib/floor';
import { payNotes } from '../lib/pay-note-data';
import { refundsByDay, refundsOf } from '../lib/refunds-data';
import { keptPrefixes } from '../lib/seller-data';
import { serialOf } from '../lib/receipt';
import { formatMinor } from '../lib/model';
import { BookButton } from '../components/link-pickers';
import { byCurrency, idsOf, purchases, topPurchases, utilityBills, venueLink } from '../lib/links';
import { ownVenue } from '../lib/page';
import { loyaltyOf, loyaltyTotals } from '../lib/loyalty-data';
import { payLink, supportAmount } from '../lib/support';
import { onlineCardOfMonth } from '../lib/stripe-data';
import { supportOf } from '../lib/support-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('nav.reports'), robots: { index: false } };
}

/**
 * Sales and income (the owner's): by day for a month, its totals by payment, the best-selling
 * items, and a search through the bills of the last six months (?q=).
 */
export default async function Reports({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale);
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const today = todayIn(ctx.timeZone || 'UTC');
  const raw = typeof searchParams.month === 'string' ? searchParams.month : '';
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : today.slice(0, 7);
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number) as [number, number];
  const nextFirst = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const last = addDays(nextFirst, -1);
  const q = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 60) : '';
  const tl = translator(locale, 'loyalty');
  const [loyalty, loyaltyMonth] = await Promise.all([
    loyaltyOf(db, venue.id).catch(() => null),
    loyaltyTotals(db, venue.id, first, last),
  ]);
  const share = await supportOf(db, venue.id);
  const online = await onlineCardOfMonth(db, venue.id, month, ctx.timeZone || 'UTC');
  const tcard = translator(locale, 'cardpay');
  const supportUrl = (await ctx.settings?.value('supportUrl').catch(() => null)) ?? null;
  const ts = translator(locale, 'support');
  // One read for everything: the last twelve months, the whole weeks of the month shown and this week.
  const yearFrom = `${shiftMonth(today.slice(0, 7), -11)}-01`;
  const weeksFrom = mondayOf(first);
  const weeksTo = addDays(mondayOf(last), 6);
  const [all, items, bills, list] = await Promise.all([
    salesDays(
      db,
      venue.id,
      weeksFrom < yearFrom ? weeksFrom : yearFrom,
      weeksTo > today ? weeksTo : today,
    ),
    topItems(db, venue.id, month, month),
    searchBills(db, venue.id, q, 50, venue.legal.prefix),
    venueLink(db, venue.id, 'shoppingList'),
  ]);
  const days = all.filter((d) => d.day >= first && d.day <= last);
  const refundDays = await refundsByDay(
    db,
    venue.id,
    weeksFrom < yearFrom ? weeksFrom : yearFrom,
    weeksTo > today ? weeksTo : today,
  );
  const refundedIn = (match: (day: string) => boolean) =>
    [...refundDays].reduce((a, [day, amount]) => (match(day) ? a + amount : a), 0);
  const nowRefunds = {
    today: refundedIn((d) => d === today),
    thisWeek: refundedIn((d) => d >= mondayOf(today) && d <= today),
    thisMonth: refundedIn((d) => d.startsWith(today.slice(0, 7))),
  };
  const monthRefunds = refundedIn((d) => d >= first && d <= last);
  const [hours, ingredients, costs, deliveries] = await Promise.all([
    hoursOf(db, venue.id, month, true, null),
    ingredientsOf(db, venue.id),
    unitCosts(db, venue.id),
    purchasesOf(db, venue.id),
  ]);
  const weeks = periodsOf(
    all.filter((d) => d.day >= weeksFrom && d.day <= weeksTo),
    'week',
  );
  const months = periodsOf(
    all.filter((d) => d.day >= yearFrom && d.day <= today),
    'month',
  );
  const nowPeriods = [
    ['today', addDaysUp(all.filter((d) => d.day === today))],
    ['thisWeek', addDaysUp(all.filter((d) => d.day >= mondayOf(today) && d.day <= today))],
    ['thisMonth', addDaysUp(all.filter((d) => d.day.startsWith(today.slice(0, 7))))],
  ] as const;
  const workedMinutes = hours.totals.reduce((a, p) => a + p.minutes, 0);
  const stockValue = ingredients.reduce(
    (a, i) => a + (worthOf(i.stock, costs?.get(i.id) ?? null) ?? 0),
    0,
  );
  const invested = deliveries
    .filter((p) => p.at.startsWith(month))
    .reduce((a, p) => a + (p.amount ?? 0), 0);
  // Each note's number as printed: with the prefix the bill was paid under.
  const notes = await payNotes(db, venue.id);
  const prefixes = await keptPrefixes(
    db,
    venue.id,
    bills.map((b) => b.id),
  );
  const [utilities, group] = await Promise.all([
    venueLink(db, venue.id, 'utilities'),
    venueLink(db, venue.id, 'expensesGroup'),
  ]);
  // Running costs: the bills of the venue's utilities with a period in the month (ADR 0035).
  const costBills =
    utilities && ctx.links
      ? await utilityBills(ctx.links, idsOf(utilities.ref), first, last).catch(() => null)
      : null;
  // The month's costs: what was bought on the venue's purchasing list in Shopping (ADR 0035).
  const bought =
    list && ctx.links
      ? await purchases(ctx.links, Number(list.ref), first, last).catch(() => null)
      : null;
  const listUrl =
    list && ctx.links
      ? ctx.links.deepLink('shopping', 'list', { id: list.ref }, { returnTo: '/reports' })
      : null;
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  const sum = (k: 'gross' | 'net' | 'tip' | 'cash' | 'card' | 'other' | 'bills') =>
    days.reduce((a, d) => a + d[k], 0);
  const tag = LOCALE_TAGS[locale];
  const monthName = new Intl.DateTimeFormat(tag, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${first}T00:00:00Z`));
  const prev = addDays(first, -1).slice(0, 7);
  const next = addDays(last, 1).slice(0, 7);
  const tr = translator(locale, 'rep');
  const shortDay = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString(tag, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  const longMonth = (key: string) =>
    new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${key}-01T00:00:00Z`),
    );
  const amount = (m: number) => formatMinor(m, venue.decimals);
  const head = [
    tr('period'),
    t('reports.bills'),
    t('reports.gross'),
    t('reports.net'),
    t('reports.vat'),
    t('reports.tips'),
    t('reports.cash'),
    t('reports.card'),
    t('reports.other'),
  ];
  const row = (label: string, p: Omit<Period, 'key'>) => [
    label,
    p.bills,
    amount(p.gross),
    amount(p.net),
    amount(p.gross - p.net),
    amount(p.tip),
    amount(p.cash),
    amount(p.card),
    amount(p.other),
  ];
  const billRefunds = await refundsOf(
    db,
    venue.id,
    bills.map((b) => b.id),
  );
  const tables: ExportTable[] = [
    {
      title: `${tr('revenue')} (${venue.currency})`,
      rows: [head, ...nowPeriods.map(([k, p]) => row(tr(k), p))],
    },
    { title: t('reports.byDay'), rows: [head, ...days.map((d) => row(d.day, d))] },
    ...(refundDays.size
      ? [
          {
            title: `${tr('refunded')} (${venue.currency})`,
            rows: [...refundDays].sort().map(([day, v]) => [day, amount(v)]),
          },
        ]
      : []),
    { title: tr('byWeek'), rows: [head, ...weeks.map((w) => row(w.key, w))] },
    { title: tr('last12'), rows: [head, ...months.map((m) => row(m.key, m))] },
    {
      title: t('reports.topItems'),
      rows: items.map((i) => [i.name, i.qty, amount(i.gross)]),
    },
    {
      title: `${tr('atAGlance')} ${month}`,
      rows: [
        [tr('workedHours'), formatHours(workedMinutes)],
        [tr('stockValue'), amount(stockValue)],
        [tr('investedMonth'), amount(invested)],
      ],
    },
  ];
  return (
    <div className="report-sheet space-y-8">
      <ReportTabs t={tr} current="/reports" month={month} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">
          {t('nav.reports')} · {monthName}
        </h1>
        <ReportTools filename={`revenue-${month}.csv`} tables={tables} />
        <nav className="flex w-full gap-3 text-sm print:hidden">
          <a href={`?month=${prev}`} className="underline">
            ← {t('reports.prev')}
          </a>
          {next <= today.slice(0, 7) ? (
            <a href={`?month=${next}`} className="underline">
              {t('reports.next')} →
            </a>
          ) : null}
        </nav>
      </header>
      <section className="space-y-2">
        <h2 className="font-semibold">{tr('revenue')}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {nowPeriods.map(([k, p]) => (
            <div key={k} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
              <p className="text-xs text-ink/60 dark:text-paper/60">{tr(k)}</p>
              <p className="text-2xl font-semibold tabular-nums">{money(p.gross)}</p>
              {nowRefunds[k] > 0 ? (
                <p className="text-xs text-red-700 dark:text-red-400">
                  {tr('refunded')}: {money(nowRefunds[k])}
                </p>
              ) : null}
              <p className="text-xs text-ink/60 dark:text-paper/60">
                {t('reports.bills')}: {p.bills}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-2">
        <h2 className="font-semibold">{tr('atAGlance')}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['workedHours', formatHours(workedMinutes), '/reports/staff'],
              ['stockValue', money(stockValue), '/reports/stock'],
              ['investedMonth', money(invested), '/reports/stock'],
            ] as const
          ).map(([k, v, href]) => (
            <Link
              key={k}
              href={`${href}?month=${month}`}
              className="rounded-lg border border-ink/10 p-3 hover:border-quake dark:border-paper/10"
            >
              <p className="text-xs text-ink/60 dark:text-paper/60">{tr(k)}</p>
              <p className="text-lg font-semibold tabular-nums">{v}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ['gross', sum('gross')],
            ['net', sum('net')],
            ['vat', sum('gross') - sum('net')],
            ['tips', sum('tip')],
            ['cash', sum('cash')],
            ['card', sum('card')],
            ['other', sum('other')],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
            <p className="text-xs text-ink/60 dark:text-paper/60">{t(`reports.${k}`)}</p>
            <p className="text-lg font-semibold tabular-nums">{money(v)}</p>
          </div>
        ))}
        <div className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
          <p className="text-xs text-ink/60 dark:text-paper/60">{t('reports.bills')}</p>
          <p className="text-lg font-semibold tabular-nums">{sum('bills')}</p>
        </div>
      </section>
      {monthRefunds > 0 ? (
        <section className="space-y-1 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <h2 className="font-semibold">
            {tr('refunded')}: {money(monthRefunds)}
          </h2>
          <p className="text-xs text-ink/60 dark:text-paper/60">{tr('refundedNote')}</p>
        </section>
      ) : null}
      {online.count > 0 ? (
        <section className="space-y-1 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <h2 className="font-semibold">{tcard('reportTitle')}</h2>
          <p className="text-sm">
            {tcard('reportLine', {
              count: String(online.count),
              amount: money(online.amountMinor),
            })}
          </p>
          {online.parts.count + online.tips.count > 0 ? (
            <p className="text-sm">
              {tcard('reportSplit', {
                parts: String(online.parts.count),
                partsAmount: money(online.parts.amountMinor),
                tips: String(online.tips.count),
                tipsAmount: money(online.tips.amountMinor),
              })}
            </p>
          ) : null}
          <p className="text-xs text-ink/60 dark:text-paper/60">{tcard('reportNote')}</p>
          <p>
            <Link href="/online-payments" className="underline hover:text-quake">
              {tcard('onlineLink')}
            </Link>
          </p>
        </section>
      ) : null}
      {share.bp > 0
        ? (() => {
            const net = sum('net');
            const amount = supportAmount(net, share.bp);
            const href =
              amount > 0 ? payLink(supportUrl, amount, venue.decimals, venue.currency) : null;
            return (
              <section className="space-y-1 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
                <h2 className="font-semibold">{ts('reportTitle')}</h2>
                <p className="flex flex-wrap items-center gap-3 text-sm">
                  <span>
                    {ts('reportLine', {
                      percent: String(share.bp / 100),
                      net: money(net),
                      amount: money(amount),
                    })}
                  </span>
                  {href ? (
                    <a className="underline" href={href} target="_blank" rel="noopener noreferrer">
                      {ts('pay')}
                    </a>
                  ) : null}
                </p>
              </section>
            );
          })()
        : null}
      {loyaltyMonth &&
      (loyalty?.on || loyaltyMonth.cards + loyaltyMonth.stamps + loyaltyMonth.rewards > 0) ? (
        <section className="space-y-2">
          <h2 className="font-semibold">{tl('reportTitle')}</h2>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['reportCards', loyaltyMonth.cards],
                ['reportStamps', loyaltyMonth.stamps],
                ['reportRewards', loyaltyMonth.rewards],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
                <p className="text-xs text-ink/60 dark:text-paper/60">{tl(k)}</p>
                <p className="text-lg font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {list ? (
        <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <h2 className="font-semibold">{t('reports.costsTitle', { name: list.name })}</h2>
          {bought ? (
            <>
              <p className="flex flex-wrap justify-between gap-3">
                <span>{t('reports.purchases')}</span>
                <span className="font-semibold tabular-nums">
                  {bought.total.toFixed(2)} {bought.currency}
                </span>
              </p>
              {bought.currency === venue.currency ? (
                <p className="flex flex-wrap justify-between gap-3">
                  <span>{t('reports.afterCosts')}</span>
                  <span className="font-semibold tabular-nums">
                    {money(sum('gross') - Math.round(bought.total * 10 ** venue.decimals))}
                  </span>
                </p>
              ) : null}
              <ol className="space-y-0.5 text-sm">
                {topPurchases(bought.items).map((p) => (
                  <li key={p.name} className="flex justify-between gap-3">
                    <span>{p.name}</span>
                    <span className="tabular-nums">{p.total.toFixed(2)}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="text-sm text-ink/70 dark:text-paper/70">
              {t('reports.costsUnavailable')}
            </p>
          )}
          <p className="flex flex-wrap gap-3">
            {listUrl ? (
              <a href={listUrl} className="text-sm underline">
                {t('reports.openList')}
              </a>
            ) : null}
            {group && bought && bought.total > 0 ? (
              <BookButton
                kind="purchases"
                month={month}
                label={t('reports.bookPurchases', { group: group.name })}
              />
            ) : null}
          </p>
        </section>
      ) : null}
      {utilities ? (
        <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <h2 className="font-semibold">{t('reports.utilitiesTitle')}</h2>
          {costBills ? (
            costBills.length ? (
              <>
                <ul className="space-y-0.5 text-sm">
                  {costBills.map((b, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>{b.utility}</span>
                      <span className="tabular-nums">
                        {b.total.toFixed(2)} {b.currency}
                      </span>
                    </li>
                  ))}
                </ul>
                {byCurrency(costBills).map((s) => (
                  <p key={s.currency} className="flex justify-between gap-3 font-semibold">
                    <span>{t('reports.utilitiesTotal')}</span>
                    <span className="tabular-nums">
                      {s.total.toFixed(2)} {s.currency}
                    </span>
                  </p>
                ))}
                {group ? (
                  <BookButton
                    kind="utilities"
                    month={month}
                    label={t('reports.bookUtilities', { group: group.name })}
                  />
                ) : null}
              </>
            ) : (
              <p className="text-sm text-ink/70 dark:text-paper/70">{t('reports.noBills')}</p>
            )
          ) : (
            <p className="text-sm text-ink/70 dark:text-paper/70">
              {t('reports.utilitiesUnavailable')}
            </p>
          )}
        </section>
      ) : null}
      <section>
        <h2 className="mb-2 font-semibold">{t('reports.byDay')}</h2>
        {days.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink/60 dark:text-paper/60">
                <th className="py-1">{t('reports.day')}</th>
                <th className="text-right">{t('reports.bills')}</th>
                <th className="text-right">{t('reports.gross')}</th>
                <th className="text-right">{t('reports.tips')}</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-t border-ink/10 dark:border-paper/10">
                  <td className="py-1">
                    {new Date(`${d.day}T12:00:00Z`).toLocaleDateString(tag, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      timeZone: 'UTC',
                    })}
                  </td>
                  <td className="text-right tabular-nums">{d.bills}</td>
                  <td className="text-right tabular-nums">{money(d.gross)}</td>
                  <td className="text-right tabular-nums">{money(d.tip)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{t('reports.noSales')}</p>
        )}
      </section>
      {(
        [
          ['byWeek', weeks, (key: string) => tr('weekOf', { day: shortDay(key) })],
          ['last12', months, longMonth],
        ] as const
      ).map(([title, list, label]) => (
        <section key={title}>
          <h2 className="mb-2 font-semibold">{tr(title)}</h2>
          {list.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink/60 dark:text-paper/60">
                  <th className="py-1">{tr('period')}</th>
                  <th className="text-right">{t('reports.bills')}</th>
                  <th className="text-right">{t('reports.gross')}</th>
                  <th className="text-right">{t('reports.tips')}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.key} className="border-t border-ink/10 dark:border-paper/10">
                    <td className="py-1">{label(p.key)}</td>
                    <td className="text-right tabular-nums">{p.bills}</td>
                    <td className="text-right tabular-nums">{money(p.gross)}</td>
                    <td className="text-right tabular-nums">{money(p.tip)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-ink/70 dark:text-paper/70">{t('reports.noSales')}</p>
          )}
        </section>
      ))}
      <section>
        <h2 className="mb-2 font-semibold">{t('reports.topItems')}</h2>
        {items.length ? (
          <ol className="space-y-1 text-sm">
            {items.slice(0, 20).map((i) => (
              <li key={i.name} className="flex justify-between gap-3">
                <span>
                  {i.qty}× {i.name}
                </span>
                <span className="tabular-nums">{money(i.gross)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{t('reports.noSales')}</p>
        )}
      </section>
      <section className="space-y-3 print:hidden">
        <h2 className="font-semibold">{t('reports.billsTitle')}</h2>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="month" value={month} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={t('reports.search')}
            aria-label={t('reports.search')}
            className="w-full max-w-sm rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
          />
          <button type="submit" className="rounded-md bg-quake px-4 py-2 font-medium text-white">
            {t('reports.searchButton')}
          </button>
        </form>
        <p className="text-xs text-ink/60 dark:text-paper/60">{t('reports.keep')}</p>
        {bills.length ? (
          <ul className="divide-y divide-ink/10 text-sm dark:divide-paper/10">
            {bills.map((b) => (
              <li key={b.id} className="flex flex-wrap items-baseline gap-3 py-2">
                <a href={`/b/${b.code}`} className="font-medium underline">
                  {b.tableName ?? '—'}
                </a>
                <span className="text-ink/60 dark:text-paper/60">
                  {formatDateTime(b.openedAt, ctx.timeZone || 'UTC', 'datetime', locale)} ·{' '}
                  {b.openedBy}
                </span>
                {b.status === 'final' && b.receiptNo !== null ? (
                  <span className="tabular-nums">
                    {t('receipt.serial')}{' '}
                    {serialOf(prefixes.get(b.id) ?? venue.legal.prefix, b.receiptNo)}
                  </span>
                ) : null}
                {b.status === 'final' ? (
                  <a href={`/receipt/${b.id}`} className="underline">
                    {t('reports.noteLink')}
                  </a>
                ) : null}
                {billRefunds.has(b.id) ? (
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    ↩️ {t('receipt.refunded')}
                  </span>
                ) : null}
                <span className="ml-auto tabular-nums">
                  {b.status === 'final'
                    ? `${money(b.gross + b.tip)} · ${t(`table.pay.${b.payment ?? 'other'}`)}${
                        notes.get(b.id) ? ` (${notes.get(b.id)})` : ''
                      }`
                    : t('reports.open')}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink/70 dark:text-paper/70">{t('reports.noBills')}</p>
        )}
      </section>
    </div>
  );
}
