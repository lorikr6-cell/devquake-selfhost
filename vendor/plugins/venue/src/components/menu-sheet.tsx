import type { CSSProperties } from 'react';
import type { MenuDesign } from '../lib/design';
import { fontStack } from '../lib/menu-fonts';

export interface SheetMenu {
  name: string;
  currency: string;
  decimals: number;
  categories: { id: number; name: string }[];
  items: {
    id: number;
    categoryId: number;
    name: string;
    description: string | null;
    priceMinor: number;
    allergens: number;
    available: boolean;
  }[];
}

/** The page's look from the owner's design: background, font, colours and the reading panel. */
export function sheetStyle(design: MenuDesign, backgroundUrl: string | null): CSSProperties {
  return {
    fontFamily: fontStack(design.font),
    color: design.panel === 'dark' ? '#f5f5f4' : design.textColor,
    backgroundColor: '#ffffff',
    backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

export const panelStyle = (design: MenuDesign): CSSProperties =>
  design.panel === 'none'
    ? {}
    : {
        background: design.panel === 'dark' ? 'rgba(17,17,17,.72)' : 'rgba(255,255,255,.82)',
        borderRadius: 12,
        padding: '28px 32px',
      };
