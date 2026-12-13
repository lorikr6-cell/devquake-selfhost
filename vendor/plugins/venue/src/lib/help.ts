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
  /** How many red numbers the picture has (the legend is `manual.sections.<id>.marks.m1…`). */
  marks: number;
}

export const HELP_GROUPS: HelpGroup[] = ['setup', 'floor', 'guests', 'team', 'sell'];

export const HELP_SECTIONS: HelpSection[] = [
  { id: 'overview', group: 'setup', shot: 'home', covers: ['/'], marks: 4 },
  { id: 'settings', group: 'setup', shot: 'settings', covers: ['/settings'], marks: 6 },
  { id: 'menu', group: 'setup', shot: 'menu', covers: ['/menu'], marks: 4 },
  {
    id: 'design',
    group: 'setup',
    shot: 'menu-design',
    covers: ['/menu/design', '/menu/print'],
    marks: 4,
  },
  { id: 'tables', group: 'setup', shot: 'tables', covers: ['/tables'], marks: 4 },
  { id: 'staff', group: 'setup', shot: 'staff', covers: ['/staff'], marks: 4 },
  { id: 'tablets', group: 'setup', shot: 'tablets', covers: ['/tablets'], marks: 4 },
  { id: 'stock', group: 'setup', shot: 'stock', covers: ['/stock'], marks: 4 },
  { id: 'suppliers', group: 'setup', shot: 'suppliers', covers: ['/suppliers'], marks: 3 },
  { id: 'floor', group: 'floor', shot: 'floor', covers: ['/floor', '/tablet'], marks: 4 },
  {
    id: 'bill',
    group: 'floor',
    shot: 'table-bill',
    covers: ['/t/:code', '/receipt/:id'],
    marks: 5,
  },
  { id: 'kitchen', group: 'floor', shot: 'kitchen', covers: ['/station/:station'], marks: 3 },
  {
    id: 'takeaway',
    group: 'floor',
    shot: 'takeaway',
    covers: ['/takeaway', '/o/:code', '/scan/:code'],
    marks: 6,
  },
  { id: 'calls', group: 'floor', shot: 'calls', covers: ['/calls'], marks: 2 },
  { id: 'reservations', group: 'floor', shot: 'reservations', covers: ['/reservations'], marks: 4 },
  { id: 'closing', group: 'floor', shot: 'closing', covers: ['/closing'], marks: 4 },
  { id: 'guestMenu', group: 'guests', shot: 'guest-menu', covers: ['/m/:slug'], marks: 0 },
  {
    id: 'venuePage',
    group: 'guests',
    shot: 'venue-page',
    covers: ['/v/:slug', '/v/:slug/c/:id', '/v/:slug/menu', '/landing', '/landing/print'],
    marks: 4,
  },
  { id: 'sticker', group: 'guests', shot: 'guest-sticker', covers: [], marks: 1 },
  { id: 'guestBill', group: 'guests', shot: 'guest-bill', covers: ['/b/:code'], marks: 2 },
  {
    id: 'booking',
    group: 'guests',
    shot: 'guest-booking',
    covers: ['/book/:slug', '/r/:code'],
    marks: 0,
  },
  {
    id: 'hygiene',
    group: 'team',
    shot: 'hygiene',
    covers: ['/hygiene', '/hygiene/print'],
    marks: 4,
  },
  { id: 'clock', group: 'team', shot: 'clock', covers: ['/clock'], marks: 4 },
  { id: 'rota', group: 'team', shot: 'rota', covers: ['/rota'], marks: 4 },
  { id: 'giftCards', group: 'sell', shot: 'gift-cards', covers: ['/gift-cards'], marks: 4 },
  {
    id: 'loyalty',
    group: 'sell',
    shot: 'loyalty',
    covers: ['/loyalty', '/l/:slug/:code'],
    marks: 4,
  },
  {
    id: 'reports',
    group: 'sell',
    shot: 'reports',
    covers: ['/reports', '/reports/staff', '/reports/stock', '/online-payments', '/feedback'],
    marks: 4,
  },
  { id: 'support', group: 'sell', shot: 'support', covers: ['/support'], marks: 0 },
];

/** Pages that need no section of their own: the manual itself and the about page. */
export const HELP_NOT_NEEDED = ['/help', '/about'];
