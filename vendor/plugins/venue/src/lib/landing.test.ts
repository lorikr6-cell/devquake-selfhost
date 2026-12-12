import { describe, expect, it } from 'vitest';
import {
  ACCENTS,
  DEFAULT_LANDING,
  LINKS_MAX,
  checkLanding,
  checkNotice,
  linksFromJson,
  paletteOf,
  safeUrl,
  showRating,
} from './landing';

const ok = { theme: 'dark', accent: 'rose', tagline: ' Best coffee ', links: [] };

describe('landing page rules', () => {
  it('accepts only the presets and trims the texts', () => {
    const r = checkLanding({
      ...ok,
      about: ' Hi\r\nthere ',
      phone: '+40 723 000 000',
      email: 'a@b.co',
    });
    expect(r.ok && r.value).toMatchObject({
      theme: 'dark',
      accent: 'rose',
      tagline: 'Best coffee',
      about: 'Hi\nthere',
    });
    expect(checkLanding({ ...ok, theme: 'neon' }).ok).toBe(false);
    expect(checkLanding({ ...ok, accent: '#ff0000' }).ok).toBe(false);
    expect(checkLanding(null).ok).toBe(false);
    expect(checkLanding({ ...ok, phone: 'call me' }).ok).toBe(false);
    expect(checkLanding({ ...ok, email: 'nope' }).ok).toBe(false);
  });

  it('allows https links only, with a label, a known icon and at most eight', () => {
    const link = { label: 'Instagram', url: 'https://instagram.com/cafe', icon: 'instagram' };
    const good = checkLanding({ ...ok, links: [link] });
    expect(good.ok && good.value.links).toEqual([{ ...link, url: 'https://instagram.com/cafe' }]);
    expect(checkLanding({ ...ok, links: [{ ...link, icon: 'bogus' }] }).ok).toBe(true);
    for (const bad of [
      'http://x.com',
      'javascript:alert(1)',
      'https://u:p@x.com',
      'https://localhost',
      'ftp://x.com',
      '',
    ])
      expect(checkLanding({ ...ok, links: [{ ...link, url: bad }] }).ok, bad).toBe(false);
    expect(checkLanding({ ...ok, links: [{ ...link, label: ' ' }] }).ok).toBe(false);
    expect(checkLanding({ ...ok, links: Array(LINKS_MAX + 1).fill(link) }).ok).toBe(false);
    expect(safeUrl('https://x.com/a b')).toBe('https://x.com/a%20b');
  });

  it('reads stored links defensively', () => {
    expect(linksFromJson(null)).toEqual([]);
    expect(linksFromJson('not json')).toEqual([]);
    expect(
      linksFromJson(
        '[{"label":"A","url":"https://a.com","icon":"maps"},{"label":"B","url":"javascript:1"}]',
      ),
    ).toEqual([{ label: 'A', url: 'https://a.com/', icon: 'maps' }]);
  });

  it('has a palette for every theme and accent, and shows the rating from three ratings', () => {
    for (const a of ACCENTS) {
      expect(paletteOf('light', a).accent).toMatch(/^#[0-9a-f]{6}$/);
      expect(paletteOf('dark', a).onAccent).toBe('#111318');
    }
    expect(showRating({ showRating: true }, 2)).toBe(false);
    expect(showRating({ showRating: true }, 3)).toBe(true);
    expect(showRating({ showRating: false }, 50)).toBe(false);
    expect(DEFAULT_LANDING.enabled).toBe(false);
  });
});

describe('the notice', () => {
  it('is one trimmed line, on only with a text, and null when not sent', () => {
    expect(checkNotice({})).toBeNull();
    expect(checkNotice({ notice: '  Closed\n today  ', noticeOn: true })).toEqual({
      text: 'Closed today',
      on: true,
    });
    expect(checkNotice({ notice: '   ', noticeOn: true })).toEqual({ text: '', on: false });
    expect(checkNotice({ notice: 'x'.repeat(500), noticeOn: false })?.text.length).toBe(300);
  });
});
