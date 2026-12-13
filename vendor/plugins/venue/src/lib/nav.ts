// The owner's navigation (pure, tested). The top bar holds what the owner uses every day; everything that is
// set up once (the menu, stock, suppliers, tables, staff, tablets) lives under Settings with its own tabs.
// Both are the owner's (the pages check it themselves: `ownVenue`); staff on a tablet reach their pages
// (floor, kitchen and bar, calls, bookings, hygiene, clock, rota, gift cards, closing) from the floor's buttons.

export const TOP_LINKS = [
  ['/', 'nav.home'],
  ['/floor', 'nav.floor'],
  ['/station/kitchen', 'nav.kitchen'],
  ['/reservations', 'reservations.nav'],
  ['/hygiene', 'hygiene.nav'],
  ['/clock', 'clock.nav'],
  ['/rota', 'rota.nav'],
  ['/gift-cards', 'gift.nav'],
  ['/closing', 'closing.nav'],
  ['/reports', 'nav.reports'],
  ['/settings', 'nav.settings'],
] as const;

/** The Settings area's pages: path, label key and the icon shown when the side menu is collapsed. */
export const SETTINGS_LINKS = [
  ['/settings', 'nav.settingsGeneral', '⚙️'],
  ['/menu', 'nav.menu', '🍽️'],
  ['/stock', 'nav.stock', '📦'],
  ['/suppliers', 'suppliers.nav', '🚚'],
  ['/tables', 'nav.tables', '🪑'],
  ['/staff', 'nav.staff', '👥'],
  ['/tablets', 'nav.tablets', '📱'],
  ['/landing', 'landing.nav', '🌐'],
  ['/takeaway', 'takeaway.nav', '🛍️'],
  ['/support', 'vip.nav', '💬'],
] as const;

/** Pages that are part of a tab (the menu's design and print views), so their tab stays marked. */
export const isCurrent = (tab: string, path: string) =>
  tab === path || (tab !== '/settings' && path.startsWith(`${tab}/`));

export interface FloorLink {
  href: string;
  /** Label key, in the root namespace (`floor.history` is written `floor.history`, as the page's `useT()` finds it). */
  key: string;
  icon: string;
  /** Who gets it: everyone on the floor, bookings (owner, managers, waiters) or the day's management (owner, managers). */
  need: 'all' | 'book' | 'close';
}

/** The pages the floor leads to (the floating menu left of the floor): path, label key, icon and who sees it. */
export const FLOOR_LINKS: readonly FloorLink[] = [
  { href: '/floor', key: 'nav.floor', icon: '🏠', need: 'all' },
  { href: '/station/kitchen', key: 'menu.stations.kitchen', icon: '🍳', need: 'all' },
  { href: '/station/bar', key: 'menu.stations.bar', icon: '🍸', need: 'all' },
  { href: '/station/coffee', key: 'menu.stations.coffee', icon: '☕', need: 'all' },
  { href: '/calls', key: 'floor.history', icon: '🔔', need: 'all' },
  { href: '/reservations', key: 'floor.reservationsLink', icon: '📅', need: 'book' },
  { href: '/takeaway', key: 'takeaway.nav', icon: '🛍️', need: 'book' },
  { href: '/hygiene', key: 'floor.hygieneLink', icon: '🧼', need: 'all' },
  { href: '/clock', key: 'clock.floorLink', icon: '⏱️', need: 'all' },
  { href: '/rota', key: 'rota.floorLink', icon: '🗓️', need: 'all' },
  { href: '/gift-cards', key: 'gift.floorLink', icon: '🎁', need: 'all' },
  { href: '/loyalty', key: 'loyalty.floorLink', icon: '⭐', need: 'all' },
  { href: '/closing', key: 'floor.closingLink', icon: '🧾', need: 'close' },
  { href: '/stock', key: 'nav.stock', icon: '📦', need: 'close' },
  { href: '/suppliers', key: 'suppliers.nav', icon: '🚚', need: 'close' },
];

/** The floor's links this person may use. */
export const floorLinksFor = (canBook: boolean, canClose: boolean, floorHref = '/floor') =>
  FLOOR_LINKS.filter((l) => l.need === 'all' || (l.need === 'book' ? canBook : canClose)).map(
    (l) => (l.key === 'nav.floor' ? { ...l, href: floorHref } : l),
  );
