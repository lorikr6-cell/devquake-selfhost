import { formatDateTime } from '@devquake/ui';
import { csvOf, entryMinutes, monthOf } from '../lib/clock';
import { hoursOf } from '../lib/clock-data';
import { todayIn } from '../lib/dates';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';
import { localeOf, translator } from '../i18n';
import { isManager } from './floor-hours';

// GET /api/floor/hours-csv?month=YYYY-MM: the month's shifts as a CSV for payroll (owner or manager).
// One row per shift with the hours as a decimal number, times in the venue's time zone.
export const GET = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (!isManager(actor)) throw new HttpError(403, 'notManager');
  const tz = ctx.timeZone || 'UTC';
  const t = translator(localeOf(ctx));
  const month = monthOf(new URL(request.url).searchParams.get('month'), todayIn(tz));
  const { entries } = await hoursOf(db, venue.id, month, true, actor.staffId);
  const when = (v: string | null) => (v ? formatDateTime(v, tz, 'datetime', localeOf(ctx)) : '');
  const body = csvOf(
    [
      t('clock.csvName'),
      t('clock.csvDay'),
      t('clock.csvIn'),
      t('clock.csvOut'),
      t('clock.csvHours'),
      t('clock.csvNote'),
    ],
    entries.map((e) => [
      e.name,
      e.day,
      when(e.clockIn),
      when(e.clockOut),
      (entryMinutes(e) / 60).toFixed(2),
      e.note ?? '',
    ]),
  );
  return new Response(`﻿${body}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="hours-${month}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
