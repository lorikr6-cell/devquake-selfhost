import type { Translate } from '@devquake/ui';
import { floorLinksFor } from '../lib/nav';
import { SettingsRail } from './settings-rail';

/**
 * The floating menu of the staff pages (kitchen, bar, calls, bookings, hygiene, hours, rota, gift cards, loyalty
 * cards, closing, stock, suppliers) on the left of each page, the same one the floor shows: icons until opened, the
 * page being shown marked, only the links the person's role allows. `floorHref` is `/tablet` on a tablet.
 */
export function FloorNav({
  t,
  role,
  current,
  floorHref = '/floor',
  requests = 0,
}: {
  t: Translate;
  role: string;
  /** The path of the page being shown (a station is `/station/<name>`). */
  current: string;
  floorHref?: string;
  requests?: number;
}) {
  const manager = role === 'owner' || role === 'manager';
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
        badge: l.href === '/reservations' ? requests : 0,
      }))}
    />
  );
}
