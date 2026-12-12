// The user manual's screens (src/i18n/manual.ts has the text of each section, src/help-shots/ its
// picture). Every page of the app must be covered by a section: manual.test.ts checks it.

export type HelpGroup = 'setup' | 'floor' | 'guests' | 'team' | 'sell';

export interface HelpSection {
  /** The key of `manual.sections.<id>`; also the anchor on the page. */
  id: string;
  group: HelpGroup;
  /** The picture's name (src/help-shots/<shot>.ts). */
  shot: string;
  /** The page(s) of the app it explains (patterns as in index.ts). */
  covers: string[];
}

export const HELP_GROUPS: HelpGroup[] = ['setup', 'floor', 'guests', 'team', 'sell'];

export const HELP_SECTIONS: HelpSection[] = [
  { id: 'overview', group: 'setup', shot: 'home', covers: ['/'] },
  { id: 'settings', group: 'setup', shot: 'settings', covers: ['/settings'] },
  { id: 'menu', group: 'setup', shot: 'menu', covers: ['/menu'] },
  { id: 'design', group: 'setup', shot: 'menu-design', covers: ['/menu/design', '/menu/print'] },
  { id: 'tables', group: 'setup', shot: 'tables', covers: ['/tables'] },
  { id: 'staff', group: 'setup', shot: 'staff', covers: ['/staff'] },
  { id: 'tablets', group: 'setup', shot: 'tablets', covers: ['/tablets'] },
  { id: 'stock', group: 'setup', shot: 'stock', covers: ['/stock'] },
  { id: 'suppliers', group: 'setup', shot: 'suppliers', covers: ['/suppliers'] },
  { id: 'floor', group: 'floor', shot: 'floor', covers: ['/floor', '/tablet'] },
  { id: 'bill', group: 'floor', shot: 'table-bill', covers: ['/t/:code', '/receipt/:id'] },
  { id: 'kitchen', group: 'floor', shot: 'kitchen', covers: ['/station/:station'] },
  { id: 'calls', group: 'floor', shot: 'calls', covers: ['/calls'] },
  { id: 'reservations', group: 'floor', shot: 'reservations', covers: ['/reservations'] },
  { id: 'closing', group: 'floor', shot: 'closing', covers: ['/closing'] },
  { id: 'guestMenu', group: 'guests', shot: 'guest-menu', covers: ['/m/:slug'] },
  { id: 'sticker', group: 'guests', shot: 'guest-sticker', covers: [] },
  { id: 'guestBill', group: 'guests', shot: 'guest-bill', covers: ['/b/:code'] },
  { id: 'booking', group: 'guests', shot: 'guest-booking', covers: ['/book/:slug', '/r/:code'] },
  { id: 'hygiene', group: 'team', shot: 'hygiene', covers: ['/hygiene', '/hygiene/print'] },
  { id: 'clock', group: 'team', shot: 'clock', covers: ['/clock'] },
  { id: 'rota', group: 'team', shot: 'rota', covers: ['/rota'] },
  { id: 'giftCards', group: 'sell', shot: 'gift-cards', covers: ['/gift-cards'] },
  { id: 'loyalty', group: 'sell', shot: 'loyalty', covers: ['/loyalty', '/l/:slug/:code'] },
  { id: 'reports', group: 'sell', shot: 'reports', covers: ['/reports'] },
  { id: 'support', group: 'sell', shot: 'support', covers: ['/support'] },
];

/** Pages that need no section of their own: the manual itself and the about page. */
export const HELP_NOT_NEEDED = ['/help', '/about'];
