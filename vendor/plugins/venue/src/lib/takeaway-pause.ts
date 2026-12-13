// Pausing new takeaway and delivery orders (0.127.0, migration 0062): for a busy kitchen. Orders already sent are
// not touched. Without the column nothing is ever paused.

import { localDayOf, type PluginDatabase } from '@devquake/plugin-sdk';
import { localDateTimeToUtc } from '@devquake/ui';

type Db = Omit<PluginDatabase, 'transaction'>;

export const PAUSE_CHOICES = ['30', '60', 'tomorrow', 'off'] as const;
export type PauseChoice = (typeof PAUSE_CHOICES)[number];

/** When the pause ends; null: not paused. 'tomorrow' is the next midnight in the zone of whoever paused. */
export function pauseUntil(choice: PauseChoice, now: Date, timeZone: string): Date | null {
  if (choice === 'off') return null;
  if (choice !== 'tomorrow') return new Date(now.getTime() + Number(choice) * 60_000);
  const [y, m, d] = localDayOf(now, timeZone).split('-').map(Number) as [number, number, number];
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  // Midnight does not exist everywhere on every day; a day from now is then close enough.
  return localDateTimeToUtc(`${next}T00:00`, timeZone) ?? new Date(now.getTime() + 86_400_000);
}

/** The end of a running pause as an ISO time, or null. */
export async function pausedUntil(db: Db, venueId: number): Promise<string | null> {
  try {
    const [r] = await db.query<{ until: Date | string }>(
      `SELECT paused_until AS until FROM venue_takeaway
        WHERE venue_id = ? AND paused_until > UTC_TIMESTAMP()`,
      [venueId],
    );
    return r ? new Date(r.until).toISOString() : null;
  } catch {
    return null;
  }
}

export async function savePause(db: Db, venueId: number, until: Date | null) {
  await db.execute('UPDATE venue_takeaway SET paused_until = ? WHERE venue_id = ?', [
    until ? until.toISOString().slice(0, 19).replace('T', ' ') : null,
    venueId,
  ]);
}
