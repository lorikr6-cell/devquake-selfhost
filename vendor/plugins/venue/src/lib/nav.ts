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
  ['/support', 'vip.nav', '💬'],
] as const;

/** Pages that are part of a tab (the menu's design and print views), so their tab stays marked. */
export const isCurrent = (tab: string, path: string) =>
  tab === path || (tab !== '/settings' && path.startsWith(`${tab}/`));
