import type { ReactNode } from 'react';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import type { Venue } from '../lib/data';
import { designOf } from '../lib/design';
import type { Palette } from '../lib/landing';
import { fontFaceCss } from '../lib/menu-fonts';
import { ownFonts } from '../lib/menu-fonts-data';
import { panelStyle, sheetStyle } from './menu-sheet';
import type { ItemStyles } from './landing-items';

type Db = NonNullable<PluginPageProps['ctx']['db']>;

export interface Skin {
  styles: ItemStyles;
  /** The order bar's colours. */
  bar: { background: string; color: string };
  /** Puts the menu in the owner's design (background, font, colours) when they show it on the public menu; else as is. */
  wrap: (node: ReactNode) => ReactNode;
}

/**
 * How the menu looks on the venue page: in the owner's menu design when they show it on the online menu (the sheet with
 * their background, font and colours), otherwise in the page's theme colours.
 */
export async function loadSkin(db: Db, venue: Venue, p: Palette): Promise<Skin> {
  const design = await designOf(db, venue.id).catch(() => null);
  if (!design?.onPublic)
    return {
      styles: {
        card: { background: p.card, borderColor: p.border },
        muted: { color: p.muted },
        accent: { color: p.accent },
      },
      bar: { background: p.accent, color: p.onAccent },
      wrap: (node) => node,
    };
  const fonts = await ownFonts(db, venue.id);
  const bg =
    design.background !== null ? `/api/menu-bg/${venue.slug}?v=${design.background}` : null;
  const css = fontFaceCss(
    [design.font],
    {
      bundled: (f) => `/api/menu-font/${f}`,
      custom: (id) => `/api/menu-font-own/${venue.slug}/${id}`,
    },
    fonts,
  );
  return {
    styles: {
      card: { borderColor: 'rgba(120,120,120,.35)' },
      muted: { opacity: 0.75 },
      accent: { color: design.accentColor },
    },
    bar: { background: design.accentColor, color: '#ffffff' },
    wrap: (node) => (
      <div
        className="-mx-4 rounded-none p-4 sm:mx-0 sm:rounded-xl sm:p-8"
        style={sheetStyle(design, bg)}
      >
        <style>{css}</style>
        <div style={panelStyle(design)}>{node}</div>
      </div>
    ),
  };
}
