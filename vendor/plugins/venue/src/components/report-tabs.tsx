import { Link } from '@devquake/ui';

export const REPORT_TABS = [
  ['/reports', 'general'],
  ['/reports/staff', 'staff'],
  ['/reports/stock', 'stock'],
] as const;

/** The Reports area's own navigation. */
export function ReportTabs({
  t,
  current,
  month,
}: {
  t: (key: string) => string;
  current: (typeof REPORT_TABS)[number][0];
  month: string;
}) {
  return (
    <>
      {/* A printed report is the report alone: no banner, top bar or footer of the site. */}
      <style>{`@media print {
      body *:not(.report-sheet):not(.report-sheet *):not(:has(.report-sheet)) { display: none !important; }
      body { background: #fff !important; }
    }`}</style>
      <nav className="flex flex-wrap gap-1 border-b border-ink/10 print:hidden dark:border-paper/10">
        {REPORT_TABS.map(([href, key]) => (
          <Link
            key={href}
            href={`${href}?month=${month}`}
            aria-current={href === current ? 'page' : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              href === current ? 'border-quake text-quake' : 'border-transparent hover:text-quake'
            }`}
          >
            {t(key)}
          </Link>
        ))}
      </nav>
    </>
  );
}

/** The month shown, with the earlier and the later one. */
export function MonthNav({
  t,
  path,
  month,
  current,
}: {
  t: (key: string) => string;
  path: string;
  month: string;
  /** This month: there is nothing later. */
  current: string;
}) {
  const shift = (delta: number) => {
    const [y, m] = month.split('-').map(Number) as [number, number];
    return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
  };
  return (
    <nav className="flex gap-3 text-sm print:hidden">
      <a href={`${path}?month=${shift(-1)}`} className="underline">
        ← {t('reports.prev')}
      </a>
      {month < current ? (
        <a href={`${path}?month=${shift(1)}`} className="underline">
          {t('reports.next')} →
        </a>
      ) : null}
    </nav>
  );
}
