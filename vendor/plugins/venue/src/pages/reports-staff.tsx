import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LOCALE_TAGS, formatDateTime, localDateTimeToUtc } from '@devquake/ui';
import { MonthNav, ReportTabs } from '../components/report-tabs';
import { ReportTools, type ExportTable } from '../components/report-tools';
import { localeOf, translator } from '../i18n';
import { entryMinutes, formatHours, monthOf, monthRange, shiftMonth } from '../lib/clock';
import { hoursOf, onShiftNow } from '../lib/clock-data';
import { addDays, todayIn } from '../lib/dates';
import { formatMinor } from '../lib/model';
import { ownVenue } from '../lib/page';
import { billsByPerson } from '../lib/reports-data';
import { shiftsBetween } from '../lib/rota-data';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('rep.staff'), robots: { index: false } };
}

/**
 * The owner's staff report for a month: who is on now, each person's planned and worked hours and the bills they
 * closed, then every clocked and every planned shift. Searchable by name (?q=), exportable and printable.
 */
export default async function StaffReport({ ctx, searchParams }: PluginPageProps) {
  const locale = localeOf(ctx);
  const t = translator(locale);
  const tr = translator(locale, 'rep');
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue, db } = own;
  const tz = ctx.timeZone || 'UTC';
  const today = todayIn(tz);
  const month = monthOf(searchParams.month, today);
  const { from, to } = monthRange(month);
  const q = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 60) : '';
  const found = (name: string) => !q || name.toLowerCase().includes(q.toLowerCase());
  const at = (day: string) =>
    localDateTimeToUtc(`${day}T00:00`, tz) ?? new Date(`${day}T00:00:00Z`);
  const [hours, shifts, bills, on, staff] = await Promise.all([
    hoursOf(db, venue.id, month, true, null),
    shiftsBetween(db, venue.id, from, to),
    billsByPerson(db, venue.id, at(from), at(`${shiftMonth(month, 1)}-01`)),
    onShiftNow(db, venue.id),
    db.query<{ id: number; name: string; role: string }>(
      'SELECT id, name, role FROM staff WHERE venue_id = ? ORDER BY name',
      [venue.id],
    ),
  ]);
  const money = (m: number) => `${formatMinor(m, venue.decimals)} ${venue.currency}`;
  const roles = new Map(staff.map((s) => [s.name, t(`staff.roles.${s.role}`)]));
  // Everyone who clocked, was planned or closed a bill in the month, plus the staff with nothing yet.
  const names = [
    ...new Set([
      ...hours.staff.map((s) => s.name),
      ...hours.totals.map((p) => p.name),
      ...shifts.map((s) => s.name),
      ...bills.map((b) => b.name),
    ]),
  ].filter(found);
  const people = names
    .map((name) => {
      const person = staff.find((s) => s.name === name);
      const total = hours.totals.find((p) => p.name === name);
      const planned = hours.planned[person ? `s:${person.id}` : `n:${name}`] ?? 0;
      const closed = bills.find((b) => b.name === name);
      return {
        name,
        role: roles.get(name) ?? '—',
        shifts: total?.entries ?? 0,
        planned,
        worked: total?.minutes ?? 0,
        bills: closed?.bills ?? 0,
        amount: closed?.amount ?? 0,
      };
    })
    .sort((a, b) => b.worked - a.worked || a.name.localeCompare(b.name));
  const difference = (p: { worked: number; planned: number }) =>
    `${p.worked < p.planned ? '−' : ''}${formatHours(Math.abs(p.worked - p.planned))}`;
  const time = (v: string) => formatDateTime(v, tz, 'time', locale);
  const date = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString(LOCALE_TAGS[locale], {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  const clocked = hours.entries
    .filter((e) => found(e.name))
    .map((e) => ({
      day: e.day,
      name: e.name,
      in: time(e.clockIn),
      out: e.clockOut ? time(e.clockOut) : '',
      hours: e.clockOut && !e.autoClosed ? formatHours(entryMinutes(e)) : '',
      note: [
        !e.clockOut ? tr('stillOn') : e.autoClosed ? tr('autoClosed') : null,
        e.editedBy ? tr('edited') : null,
        e.note,
      ]
        .filter(Boolean)
        .join(' · '),
    }));
  const planned = shifts.filter((s) => found(s.name));
  const monthName = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${from}T00:00:00Z`));
  const perPersonHead = [
    tr('person'),
    tr('role'),
    tr('shifts'),
    tr('planned'),
    tr('worked'),
    tr('difference'),
    tr('billsClosed'),
    `${tr('billed')} (${venue.currency})`,
  ];
  const perPerson = people.map((p) => [
    p.name,
    p.role,
    p.shifts,
    formatHours(p.planned),
    formatHours(p.worked),
    difference(p),
    p.bills,
    formatMinor(p.amount, venue.decimals),
  ]);
  const clockHead = [
    tr('date'),
    tr('person'),
    tr('clockIn'),
    tr('clockOut'),
    tr('hours'),
    tr('note'),
  ];
  const rotaHead = [tr('date'), tr('person'), tr('clockIn'), tr('clockOut'), tr('note')];
  const tables: ExportTable[] = [
    { title: `${tr('perPerson')} ${month}`, rows: [perPersonHead, ...perPerson] },
    {
      title: tr('clocked'),
      rows: [clockHead, ...clocked.map((c) => [c.day, c.name, c.in, c.out, c.hours, c.note])],
    },
    {
      title: tr('rota'),
      rows: [rotaHead, ...planned.map((s) => [s.day, s.name, s.start, s.end, s.note ?? ''])],
    },
  ];
  const nowOn = on.filter((e) => found(e.name) && e.day >= addDays(today, -1));
  return (
    <div className="report-sheet space-y-6">
      <ReportTabs t={tr} current="/reports/staff" month={month} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">
          {tr('staff')} · {monthName}
        </h1>
        <ReportTools filename={`staff-${month}.csv`} tables={tables} />
      </header>
      <MonthNav t={t} path="/reports/staff" month={month} current={today.slice(0, 7)} />
      <form className="flex flex-wrap gap-2 print:hidden">
        <input type="hidden" name="month" value={month} />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={tr('searchPerson')}
          aria-label={tr('searchPerson')}
          className="w-full max-w-sm rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
        />
        <button type="submit" className="rounded-md bg-quake px-4 py-2 font-medium text-white">
          {tr('search')}
        </button>
      </form>
      <section className="space-y-1">
        <h2 className="font-semibold">{tr('onShift')}</h2>
        <p className="text-sm">
          {nowOn.length
            ? nowOn.map((e) => `${e.name} (${time(e.clockIn)})`).join(', ')
            : tr('nobody')}
        </p>
      </section>
      <Table title={tr('perPerson')} head={perPersonHead} rows={perPerson} empty={tr('none')} />
      <p className="text-xs text-ink/60 dark:text-paper/60">{tr('staffHint')}</p>
      <Table
        title={tr('clocked')}
        head={clockHead}
        rows={clocked.map((c) => [date(c.day), c.name, c.in, c.out, c.hours, c.note])}
        empty={tr('none')}
      />
      <Table
        title={tr('rota')}
        head={rotaHead}
        rows={planned.map((s) => [date(s.day), s.name, s.start, s.end, s.note ?? ''])}
        empty={tr('none')}
      />
    </div>
  );
}

function Table({
  title,
  head,
  rows,
  empty,
}: {
  title: string;
  head: string[];
  rows: (string | number)[][];
  empty: string;
}) {
  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink/60 dark:text-paper/60">
                {head.map((h) => (
                  <th key={h} className="py-1 pr-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-ink/10 dark:border-paper/10">
                  {r.map((c, j) => (
                    <td key={j} className="py-1 pr-3 tabular-nums">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-ink/70 dark:text-paper/70">{empty}</p>
      )}
    </section>
  );
}
