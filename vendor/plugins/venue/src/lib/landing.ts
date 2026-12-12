// The venue's landing page (migration 0043): what the owner may choose and how it is checked (pure, tested).

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export const ACCENTS = ['amber', 'rose', 'emerald', 'sky', 'violet', 'slate'] as const;
export type Accent = (typeof ACCENTS)[number];
/** The small icons a link may have (shown as a symbol before its label). */
export const ICONS = {
  website: '🌐',
  instagram: '📸',
  facebook: '👍',
  tiktok: '🎵',
  x: '✖️',
  youtube: '▶️',
  whatsapp: '💬',
  maps: '📍',
  tripadvisor: '🦉',
  menu: '🍽️',
  delivery: '🛵',
} as const;
export type Icon = keyof typeof ICONS;
export const ICON_KEYS = Object.keys(ICONS) as Icon[];

export const LINKS_MAX = 8;
export const LABEL_MAX = 40;
export const URL_MAX = 300;
/** The average rating is shown only from this many ratings (one angry guest should not be the whole picture). */
export const RATING_MIN = 3;
/** The cover picture as a data address, at most this many characters (about 180 KB); made in the owner's browser. */
export const COVER_MAX_CHARS = 250_000;
/** The notice at the top of the page (holiday hours, closed today): at most this many characters. */
export const NOTICE_MAX = 300;

export interface Notice {
  text: string;
  on: boolean;
}

/** The owner's notice from a request body: one line of text; it can only be on when it has a text. Null when not sent. */
export function checkNotice(body: Record<string, unknown>): Notice | null {
  if (typeof body.notice !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const text = body.notice
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NOTICE_MAX);
  return { text, on: body.noticeOn === true && text.length > 0 };
}

export interface LandingLink {
  label: string;
  url: string;
  icon: Icon;
}

export interface Landing {
  enabled: boolean;
  theme: Theme;
  accent: Accent;
  tagline: string;
  about: string;
  showMenu: boolean;
  showHours: boolean;
  showRating: boolean;
  address: string;
  phone: string;
  email: string;
  links: LandingLink[];
}

export const DEFAULT_LANDING: Landing = {
  enabled: false,
  theme: 'light',
  accent: 'amber',
  tagline: '',
  about: '',
  showMenu: true,
  showHours: true,
  showRating: true,
  address: '',
  phone: '',
  email: '',
  links: [],
};

export type LandingCheck = { ok: true; value: Omit<Landing, 'enabled'> } | { ok: false };

// eslint-disable-next-line no-control-regex
const clean = (v: unknown, max: number) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .trim()
        .slice(0, max)
    : '';

/** A web address a link may point to: https only, no credentials; else null. */
export function safeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (text.length === 0 || text.length > URL_MAX) return null;
  try {
    const u = new URL(text);
    if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.'))
      return null;
    return u.toString();
  } catch {
    return null;
  }
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const PHONE = /^[0-9+()\-./ ]{3,40}$/;

/** The owner's choices from a request body; `{ ok: false }` for a theme, colour, link or contact that is not allowed. */
export function checkLanding(raw: unknown): LandingCheck {
  if (!raw || typeof raw !== 'object') return { ok: false };
  const b = raw as Record<string, unknown>;
  const theme = THEMES.find((t) => t === b.theme);
  const accent = ACCENTS.find((a) => a === b.accent);
  if (!theme || !accent) return { ok: false };
  const phone = clean(b.phone, 40);
  const email = clean(b.email, 120);
  if (phone && !PHONE.test(phone)) return { ok: false };
  if (email && !EMAIL.test(email)) return { ok: false };
  const rawLinks = Array.isArray(b.links) ? b.links : [];
  if (rawLinks.length > LINKS_MAX) return { ok: false };
  const links: LandingLink[] = [];
  for (const l of rawLinks) {
    if (!l || typeof l !== 'object') return { ok: false };
    const o = l as Record<string, unknown>;
    const label = clean(o.label, LABEL_MAX);
    const url = safeUrl(o.url);
    const icon = ICON_KEYS.find((k) => k === o.icon) ?? 'website';
    if (!label || !url) return { ok: false };
    links.push({ label, url, icon });
  }
  return {
    ok: true,
    value: {
      theme,
      accent,
      tagline: clean(b.tagline, 160),
      about:
        typeof b.about === 'string'
          ? b.about
              .replace(/\r\n?/g, '\n')
              .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
              .trim()
              .slice(0, 1200)
          : '',
      showMenu: b.showMenu !== false,
      showHours: b.showHours !== false,
      showRating: b.showRating !== false,
      address: clean(b.address, 200),
      phone,
      email,
      links,
    },
  };
}

/** The links column as stored (JSON text) → the list; anything unreadable gives none. */
export function linksFromJson(text: string | null): LandingLink[] {
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    const out: LandingLink[] = [];
    for (const l of parsed.slice(0, LINKS_MAX)) {
      const o = l as Record<string, unknown>;
      const url = safeUrl(o?.url);
      const label = clean(o?.label, LABEL_MAX);
      if (url && label)
        out.push({ label, url, icon: ICON_KEYS.find((k) => k === o.icon) ?? 'website' });
    }
    return out;
  } catch {
    return [];
  }
}

export interface Palette {
  bg: string;
  fg: string;
  muted: string;
  card: string;
  border: string;
  accent: string;
  onAccent: string;
}

const BASE: Record<Theme, Omit<Palette, 'accent' | 'onAccent'>> = {
  light: { bg: '#fffdf8', fg: '#1f2937', muted: '#6b7280', card: '#ffffff', border: '#e5e7eb' },
  dark: { bg: '#111318', fg: '#f3f4f6', muted: '#9ca3af', card: '#1b1f27', border: '#2a2f3a' },
};
const ACCENT_COLOURS: Record<Accent, { light: string; dark: string }> = {
  amber: { light: '#b45309', dark: '#f59e0b' },
  rose: { light: '#be123c', dark: '#fb7185' },
  emerald: { light: '#047857', dark: '#34d399' },
  sky: { light: '#0369a1', dark: '#38bdf8' },
  violet: { light: '#6d28d9', dark: '#a78bfa' },
  slate: { light: '#334155', dark: '#cbd5e1' },
};

/** The colours of a theme preset with an accent: text on the accent is white (light) or near-black (dark) for contrast. */
export function paletteOf(theme: Theme, accent: Accent): Palette {
  return {
    ...BASE[theme],
    accent: ACCENT_COLOURS[accent][theme],
    onAccent: theme === 'light' ? '#ffffff' : '#111318',
  };
}

/** Whether the average rating is shown on the page. */
export const showRating = (landing: Pick<Landing, 'showRating'>, count: number) =>
  landing.showRating && count >= RATING_MIN;
