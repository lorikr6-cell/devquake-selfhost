import { BUNDLED_FONTS } from './menu-fonts.generated';

// The menu's fonts (pure, tested). Bundled fonts are open-licence (SIL OFL) files served from our
// own origin, so the menu looks the same on every device and printer and no third party is
// contacted; the owner can add up to three of their own. A design stores a font's id.

/** The five original names keep working: each now points at a real bundled font. */
export const FONT_ALIASES: Record<string, string> = {
  serif: 'lora',
  sans: 'inter',
  hand: 'caveat',
  classic: 'playfair-display',
  modern: 'montserrat',
};

/** The fonts in the order the owner sees them (the original names first). */
export const BUILTIN_FONT_IDS: string[] = [
  ...Object.keys(FONT_ALIASES),
  ...BUNDLED_FONTS.map((f) => f.slug).filter((s) => !Object.values(FONT_ALIASES).includes(s)),
];

const GENERIC: Record<string, string> = {
  lora: 'Georgia, serif',
  inter: 'Arial, sans-serif',
  caveat: '"Comic Sans MS", cursive',
  'playfair-display': '"Times New Roman", serif',
  montserrat: '"Trebuchet MS", sans-serif',
  'dancing-script': 'cursive',
  'cormorant-garamond': 'Georgia, serif',
  'roboto-slab': 'Georgia, serif',
  nunito: 'Arial, sans-serif',
  oswald: 'Impact, sans-serif',
  'abril-fatface': 'Georgia, serif',
  'courier-prime': '"Courier New", monospace',
};

export const CUSTOM_FONTS_MAX = 3;
export const CUSTOM_FONT_MAX_BYTES = 400 * 1024;
export const CUSTOM_NAME_MAX = 40;

export const isCustomFontId = (id: string) => /^c[1-9]\d{0,9}$/.test(id);
export const customFontIdOf = (id: string) => (isCustomFontId(id) ? Number(id.slice(1)) : null);

export const slugOf = (id: string): string | null =>
  FONT_ALIASES[id] ?? (BUNDLED_FONTS.some((f) => f.slug === id) ? id : null);

/** True for a bundled font, or for one of the venue's own fonts (`customIds`). */
export const isFontId = (id: unknown, customIds: number[] = []): id is string =>
  typeof id === 'string' &&
  (slugOf(id) !== null || (isCustomFontId(id) && customIds.includes(customFontIdOf(id)!)));

/** The name shown for a font (a proper name, the same in every language). */
export function fontLabel(id: string, customs: { id: number; name: string }[] = []): string {
  const slug = slugOf(id);
  if (slug) return BUNDLED_FONTS.find((f) => f.slug === slug)!.family;
  const c = customs.find((x) => `c${x.id}` === id);
  return c?.name ?? id;
}

/** The CSS family name a font is loaded under (ours, so it never clashes with an installed font). */
export function cssFamily(id: string): string {
  const slug = slugOf(id);
  if (slug) return `DQ Menu ${BUNDLED_FONTS.find((f) => f.slug === slug)!.family}`;
  return `DQ Menu Own ${customFontIdOf(id) ?? 0}`;
}

/** The font-family value: the font, then a close system font while it loads. */
export function fontStack(id: string): string {
  const slug = slugOf(id);
  return `"${cssFamily(id)}", ${slug ? GENERIC[slug] : 'sans-serif'}`;
}

/** A bundled font's file name: `lora-700-latin.woff2`. */
export const fileName = (slug: string, weight: number, subset: string) =>
  `${slug}-${weight}-${subset}.woff2`;

const FILE = /^([a-z]+(?:-[a-z]+)*)-(400|700)-(latin|latin-ext)\.woff2$/;
export function parseFileName(name: string) {
  const m = FILE.exec(name);
  if (!m) return null;
  const font = BUNDLED_FONTS.find((f) => f.slug === m[1]);
  const weight = Number(m[2]);
  if (!font || !(font.weights as readonly number[]).includes(weight)) return null;
  return { slug: font.slug, weight, subset: m[3] as 'latin' | 'latin-ext' };
}

export const FORMAT_OF_MIME: Record<string, string> = {
  'font/woff2': 'woff2',
  'font/woff': 'woff',
  'font/ttf': 'truetype',
  'font/otf': 'opentype',
};

export interface FontUrls {
  bundled: (file: string) => string;
  custom: (id: number) => string;
}

/**
 * The @font-face rules for some fonts (ids). Browsers download a file only when the page uses it.
 * `customs` carries the venue's own fonts' types.
 */
export function fontFaceCss(
  ids: string[],
  urls: FontUrls,
  customs: { id: number; mime: string }[] = [],
): string {
  const out: string[] = [];
  for (const id of new Set(ids)) {
    const slug = slugOf(id);
    if (slug) {
      const f = BUNDLED_FONTS.find((x) => x.slug === slug)!;
      for (const weight of f.weights)
        for (const subset of ['latin', 'latin-ext'] as const)
          out.push(
            `@font-face{font-family:"${cssFamily(id)}";font-style:normal;font-weight:${weight};` +
              `font-display:swap;src:url(${urls.bundled(fileName(slug, weight, subset))}) format("woff2");` +
              `unicode-range:${f.ranges[subset]}}`,
          );
      continue;
    }
    const n = customFontIdOf(id);
    const c = customs.find((x) => x.id === n);
    if (n !== null && c && FORMAT_OF_MIME[c.mime])
      out.push(
        `@font-face{font-family:"${cssFamily(id)}";font-style:normal;font-weight:400;` +
          `font-display:swap;src:url(${urls.custom(n)}) format("${FORMAT_OF_MIME[c.mime]}")}`,
      );
  }
  return out.join('\n');
}

/** A font file's type from its first bytes (woff2, woff, ttf or otf); anything else is refused. */
export function sniffFont(bytes: Uint8Array): keyof typeof FORMAT_OF_MIME | null {
  if (bytes.length < 12) return null;
  const tag = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  if (tag === 'wOF2') return 'font/woff2';
  if (tag === 'wOFF') return 'font/woff';
  if (tag === 'OTTO') return 'font/otf';
  if (tag === 'true' || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0))
    return 'font/ttf';
  return null;
}

/** The owner's name for their font: trimmed, 1 to 40 characters, no markup characters. */
export function checkFontName(raw: unknown): string | null {
  const name = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  return name && name.length <= CUSTOM_NAME_MAX && !/[<>"'`\\]/.test(name) ? name : null;
}
