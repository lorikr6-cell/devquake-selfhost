import type { PluginDatabase } from '@devquake/plugin-sdk';
import { salesDays } from './floor';
import {
  NO_SUPPORT,
  periodsOf,
  supportAmount,
  type SupportPeriod,
  type SupportSettings,
  type SupportSpan,
} from './support';

type Db = Omit<PluginDatabase, 'transaction'>;

// The voluntary support share in the venue's database (migration 0034, ADR 0119). Nothing here takes
// money: it stores the owner's choice and works out an amount from the sales numbers.

/** The venue's choice (not part of the venue row); off while migration 0034 is not applied. */
export async function supportOf(db: Db, venueId: number): Promise<SupportSettings> {
  try {
    const [r] = await db.query<{
      support_bp: number | string;
      support_period: string;
      support_agreed_at: string | Date | null;
    }>('SELECT support_bp, support_period, support_agreed_at FROM venues WHERE id = ?', [venueId]);
    if (!r) return NO_SUPPORT;
    return {
      bp: Number(r.support_bp),
      period: r.support_period === 'day' ? 'day' : 'month',
      agreedAt: r.support_agreed_at ? new Date(r.support_agreed_at).toISOString() : null,
    };
  } catch {
    return NO_SUPPORT;
  }
}

/** Saves the choice; the time of the agreement is kept while the share stays on, cleared when it is off. */
export async function setSupport(
  db: Db,
  venueId: number,
  value: { bp: number; period: SupportPeriod },
) {
  await db.execute(
    `UPDATE venues SET support_bp = ?, support_period = ?,
            support_agreed_at = CASE WHEN ? = 0 THEN NULL ELSE COALESCE(support_agreed_at, UTC_TIMESTAMP()) END
      WHERE id = ?`,
    [value.bp, value.period, value.bp, venueId],
  );
}

export interface SupportAmounts {
  current: SupportSpan & { netMinor: number; amountMinor: number };
  last: SupportSpan & { netMinor: number; amountMinor: number };
}

/** The net sales of the current and the last period and the share of them. */
export async function supportAmounts(
  db: Db,
  venueId: number,
  settings: SupportSettings,
  today: string,
): Promise<SupportAmounts> {
  const spans = periodsOf(settings.period, today);
  const sum = async (span: SupportSpan) => {
    const days = await salesDays(db, venueId, span.from, span.to);
    const netMinor = days.reduce((a, d) => a + d.net, 0);
    return { ...span, netMinor, amountMinor: supportAmount(netMinor, settings.bp) };
  };
  const [current, last] = await Promise.all([sum(spans.current), sum(spans.last)]);
  return { current, last };
}
