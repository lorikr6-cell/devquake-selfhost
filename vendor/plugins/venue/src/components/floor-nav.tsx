import type { Translate } from '@devquake/ui';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import { requestCount } from '../lib/booking-data';
import { todayIn } from '../lib/dates';
import { floorLinksFor } from '../lib/nav';
import { SettingsRail } from './settings-rail';

/**
 * The floating menu of the staff pages (kitchen, bar, calls, bookings, hygiene, hours, rota, gift cards, loyalty
 * cards, closing, stock, suppliers) on the left of each page, the same one the floor shows: icons until opened, the
 * page being shown marked, only the links the person's role allows. `floorHref` is `/tablet` on a tablet.
 */
export async function FloorNav({
  t,
  role,
  current,
  floorHref = '/floor',
  requests,
  db,
  venueId,
  timeZone,
}: {
  t: Translate;
  role: string;
  /** The path of the page being shown (a station is `/station/<name>`). */
  current: string;
  floorHref?: string;
  /** Open booking requests; when not given they are counted (for the roles that handle bookings). */
  requests?: number;
  db?: Omit<PluginDatabase, 'transaction'>;
  venueId?: number;
  timeZone?: string;
}) {
  const manager = role === 'owner' || role === 'manager';
  const count =
    requests ??
    (db && venueId !== undefined && (manager || role === 'waiter')
      ? await requestCount(db, venueId, todayIn(timeZone || 'UTC')).catch(() => 0)
      : 0);
  return (
    <SettingsRail
      label={t('nav.floor')}
      openLabel={t('nav.sidebarOpen')}
      closeLabel={t('nav.sidebarClose')}
      items={floorLinksFor(manager || role === 'waiter', manager, floorHref).map((l) => ({
        href: l.href,
        icon: l.icon,
        label: t(l.key),
        current: l.key === 'nav.floor' ? current === '/floor' : l.href === current,
        badge: l.href === '/reservations' ? count : 0,
      }))}
    />
  );
}
