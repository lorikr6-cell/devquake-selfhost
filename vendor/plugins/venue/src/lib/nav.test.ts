import { describe, expect, it } from 'vitest';
import plugin from '../index';
import { FLOOR_LINKS, floorLinksFor, SETTINGS_LINKS, TOP_LINKS, isCurrent } from './nav';

// Pages that are deliberately not a tab: public pages (menu, booking, bill, sticker), the tablet's own door, the
// help and about pages, detail and print views reached from a page, and the pages staff open from the floor.
const NOT_A_TAB = new Set([
  '/help',
  '/about',
  '/tablet',
  '/menu/design',
  '/menu/print',
  '/landing/print',
  '/hygiene/print',
  '/receipt/:id',
  '/calls',
  '/station/:station',
  '/loyalty',
  '/online-payments',
  // Tabs of the Reports page.
  '/reports/staff',
  '/reports/stock',
  '/feedback',
]);

describe('navigation', () => {
  it('gives every Settings page an icon for the collapsed side menu', () => {
    for (const [href, , icon] of SETTINGS_LINKS) expect(icon.length, href).toBeGreaterThan(0);
  });

  const pages = Object.keys(plugin.pages ?? {});
  const links = new Set<string>([...TOP_LINKS, ...SETTINGS_LINKS].map(([href]) => href));

  it('reaches every page the owner uses from the top bar or the Settings tabs', () => {
    const missing = pages.filter((p) => !p.includes(':') && !NOT_A_TAB.has(p) && !links.has(p));
    expect(missing).toEqual([]);
  });

  it('keeps only real pages in the links', () => {
    for (const [href] of [...TOP_LINKS, ...SETTINGS_LINKS]) {
      const real =
        pages.includes(href) || pages.some((p) => p.startsWith(href.replace(/[^/]+$/, '')));
      expect(real, href).toBe(true);
    }
  });

  it('puts each page in one place only, apart from Settings itself', () => {
    const top = new Set<string>(TOP_LINKS.map(([h]) => h));
    const both = SETTINGS_LINKS.map(([h]) => h).filter((h) => top.has(h));
    expect(both).toEqual(['/settings']);
  });

  it('keeps a tab marked on its own sub-pages', () => {
    expect(isCurrent('/menu', '/menu')).toBe(true);
    expect(isCurrent('/menu', '/menu/design')).toBe(true);
    expect(isCurrent('/stock', '/menu')).toBe(false);
    expect(isCurrent('/settings', '/settings/x')).toBe(false);
  });

  it('fits in the top bar: fewer links than before', () => {
    expect(TOP_LINKS.length).toBeLessThanOrEqual(11);
  });

  it('shows each role only its floor links', () => {
    const hrefs = (b: boolean, c: boolean) => floorLinksFor(b, c).map((l) => l.href);
    expect(hrefs(false, false)).not.toContain('/reservations');
    expect(hrefs(false, false)).not.toContain('/closing');
    expect(hrefs(true, false)).toContain('/reservations');
    expect(hrefs(true, false)).not.toContain('/stock');
    expect(hrefs(true, true)).toEqual(FLOOR_LINKS.map((l) => l.href));
    for (const l of FLOOR_LINKS) expect(l.icon.length, l.href).toBeGreaterThan(0);
  });
});
