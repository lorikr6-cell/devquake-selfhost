import type { PluginContext } from '@devquake/plugin-sdk';
import { COUNTRY_ZONES } from './model';

function valid(zone: string | null | undefined): zone is string {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * The time zone that decides a venue's "today", its opening hours and its closing day: the venue's own (set in
 * Settings → Happy hours), else its country's (Hungary, Romania), else the viewer's, else UTC. The owner's and the
 * waiters' apps send no time-zone cookie, so before this their "today" was UTC's and a Romanian venue showed
 * yesterday's bookings from midnight to 2 am (found 2026-12-18 by trying the Android app).
 */
export function venueZone(
  venue: { timeZone: string | null; country: string },
  viewerZone: string | undefined,
): string {
  if (valid(venue.timeZone)) return venue.timeZone;
  const country = COUNTRY_ZONES[venue.country.toUpperCase()];
  if (valid(country)) return country;
  return valid(viewerZone) ? viewerZone : 'UTC';
}

/** The plugin context for work on a venue's days: `timeZone` is the venue's (see venueZone). */
export function inVenueZone(
  ctx: PluginContext,
  venue: { timeZone: string | null; country: string },
): PluginContext {
  return { ...ctx, timeZone: venueZone(venue, ctx.timeZone) };
}
