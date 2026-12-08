// The colours a member has kept in ArtQuake's colour blocks (pure, tested). The palette has a
// fixed number of blocks; a member can replace any of them with a colour of their own (by
// dragging a colour onto it, or by right-clicking it and choosing a colour), and the replacement
// stays on this device in every place that offers the palette. The native apps do the same
// (windows/ArtQuake/Core/PinnedColours.cs).

/** Where the replaced blocks are remembered in the browser. */
export const PINNED_KEY = 'dq-aq-pinned';

/** The drag-and-drop type of a colour being dragged onto a block (its `#rrggbb`). */
export const COLOUR_DRAG_TYPE = 'text/x-dq-colour';

/** Block number → `#rrggbb` (lower case) for the blocks that were replaced. */
export type Pinned = Record<number, string>;

const HEX = /^#[0-9a-f]{6}$/;

/** `#rrggbb` in lower case from a colour with or without opacity, or null when it is not a colour. */
export function plainColour(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const c = value.trim().toLowerCase().slice(0, 7);
  return HEX.test(c) ? c : null;
}

/** What was kept: the stored JSON (or object), reduced to valid blocks of a palette of `slots`. */
export function parsePinned(raw: unknown, slots: number): Pinned {
  let data: unknown = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const out: Pinned = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    const index = Number(key);
    const colour = plainColour(value);
    if (Number.isInteger(index) && index >= 0 && index < slots && colour) out[index] = colour;
  }
  return out;
}

/** The palette as shown: the replaced blocks with their own colour. */
export function withPinned(palette: readonly string[], pinned: Pinned): string[] {
  return palette.map((c, i) => pinned[i] ?? c);
}

/** Replaces one block (anything that is not a block or a colour changes nothing). */
export function pinColour(pinned: Pinned, index: number, colour: unknown, slots: number): Pinned {
  const c = plainColour(colour);
  if (!c || !Number.isInteger(index) || index < 0 || index >= slots) return pinned;
  return pinned[index] === c ? pinned : { ...pinned, [index]: c };
}

/** Puts a block back to its original colour. */
export function unpinColour(pinned: Pinned, index: number): Pinned {
  if (!(index in pinned)) return pinned;
  const next = { ...pinned };
  delete next[index];
  return next;
}

/** The colour blocks every palette starts with: the brand's, and plain comic colours. */
export const PALETTE = [
  '#141414',
  '#ffffff',
  '#e63946',
  '#e4572e',
  '#f4a261',
  '#ffd43b',
  '#b7e4c7',
  '#2a9d8f',
  '#8ecae6',
  '#1d6fd8',
  '#7b2cbf',
  '#ffcad4',
  '#d9d4c7',
  '#9d8189',
  '#6c757d',
  '#7f5539',
] as const;

/** HSV (h 0–360, s and v 0–1) of a `#rrggbb` colour. */
export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

/** Lower-case `#rrggbb` of an HSV colour. */
export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  const part = (q: number) =>
    Math.round(Math.min(255, Math.max(0, (q + m) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}
