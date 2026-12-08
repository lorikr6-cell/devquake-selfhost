import { describe, expect, it } from 'vitest';
import {
  BUILTIN_FONT_IDS,
  FONT_ALIASES,
  checkFontName,
  cssFamily,
  fontFaceCss,
  fontStack,
  isFontId,
  parseFileName,
  slugOf,
  sniffFont,
} from './menu-fonts';
import { BUNDLED_FONTS } from './menu-fonts.generated';
import { FONT_LOADERS } from './font-loaders';

const urls = { bundled: (f: string) => `/api/menu-font/${f}`, custom: (n: number) => `/own/${n}` };

describe('the bundled fonts', () => {
  it('has a distinct real font behind every choice, so handwriting and classic differ', () => {
    expect(new Set(BUILTIN_FONT_IDS.map(slugOf)).size).toBe(BUILTIN_FONT_IDS.length);
    expect(slugOf('hand')).toBe('caveat');
    expect(slugOf('classic')).toBe('playfair-display');
    expect(fontStack('hand')).not.toBe(fontStack('classic'));
    expect(BUILTIN_FONT_IDS.length).toBeGreaterThanOrEqual(12);
  });

  it('has a loader for every font, and each original name points at one', () => {
    expect(Object.keys(FONT_LOADERS).sort()).toEqual(BUNDLED_FONTS.map((f) => f.slug).sort());
    for (const slug of Object.values(FONT_ALIASES))
      expect(FONT_LOADERS[slug]).toBeTypeOf('function');
  });

  it('covers the languages’ letters (Romanian ș ț, Hungarian ő ű) in the latin-ext range', () => {
    const inRange = (range: string, cp: number) =>
      range.split(',').some((r) => {
        const [a, b] =
          r.replace('U+', '').split('-U+').length > 1
            ? r.replace('U+', '').split('-U+')
            : r.replace('U+', '').split('-');
        const lo = parseInt(a!, 16);
        const hi = parseInt(b ?? a!, 16);
        return cp >= lo && cp <= hi;
      });
    for (const f of BUNDLED_FONTS)
      for (const ch of ['ș', 'ț', 'ő', 'ű', 'ă'])
        expect(inRange(f.ranges['latin-ext'], ch.codePointAt(0)!), `${f.slug} ${ch}`).toBe(true);
  });
});

describe('font ids and css', () => {
  it('accepts bundled fonts and only the venue’s own custom fonts', () => {
    expect(isFontId('serif')).toBe(true);
    expect(isFontId('dancing-script')).toBe(true);
    expect(isFontId('comic')).toBe(false);
    expect(isFontId('c7')).toBe(false);
    expect(isFontId('c7', [7])).toBe(true);
    expect(isFontId('c7', [8])).toBe(false);
    expect(isFontId(42)).toBe(false);
  });

  it('writes @font-face rules only for the fonts asked for, with our own family names', () => {
    const css = fontFaceCss(['hand', 'hand', 'c3'], urls, [{ id: 3, mime: 'font/woff2' }]);
    expect(css).toContain('font-family:"DQ Menu Caveat"');
    expect(css).toContain('/api/menu-font/caveat-700-latin-ext.woff2');
    expect(css).toContain(`font-family:"${cssFamily('c3')}"`);
    expect(css).toContain('format("woff2")');
    expect(css).not.toContain('Lora');
    expect(css.match(/DQ Menu Caveat/g)).toHaveLength(4); // 2 weights x 2 subsets, once
    // an unknown own font writes nothing
    expect(fontFaceCss(['c9'], urls, [])).toBe('');
  });

  it('reads bundled file names strictly', () => {
    expect(parseFileName('lora-700-latin.woff2')).toEqual({
      slug: 'lora',
      weight: 700,
      subset: 'latin',
    });
    expect(parseFileName('abril-fatface-700-latin.woff2')).toBeNull(); // only regular exists
    for (const bad of ['../x.woff2', 'lora-500-latin.woff2', 'lora-400-greek.woff2', 'lora.woff2'])
      expect(parseFileName(bad)).toBeNull();
  });
});

describe('uploaded fonts', () => {
  const head = (s: string | number[]) =>
    new Uint8Array([
      ...(typeof s === 'string' ? [...s].map((c) => c.charCodeAt(0)) : s),
      ...Array(12).fill(0),
    ]);
  it('is recognised by its content, never by its name', () => {
    expect(sniffFont(head('wOF2'))).toBe('font/woff2');
    expect(sniffFont(head('wOFF'))).toBe('font/woff');
    expect(sniffFont(head('OTTO'))).toBe('font/otf');
    expect(sniffFont(head([0, 1, 0, 0]))).toBe('font/ttf');
    expect(sniffFont(head('true'))).toBe('font/ttf');
    expect(sniffFont(head('<svg'))).toBeNull();
    expect(sniffFont(head('MZ'))).toBeNull();
    expect(sniffFont(new Uint8Array(3))).toBeNull();
  });
  it('names fonts plainly', () => {
    expect(checkFontName('  My   Font ')).toBe('My Font');
    expect(checkFontName('')).toBeNull();
    expect(checkFontName('x'.repeat(41))).toBeNull();
    expect(checkFontName('a"b')).toBeNull();
    expect(checkFontName('<b>')).toBeNull();
  });
});
