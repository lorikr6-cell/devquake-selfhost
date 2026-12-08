import { formatMm, type MenuFormat } from './design';

// The menu in pages (pure, tested). The page has a fixed logical width, so its layout does not
// depend on the screen; the browser measures each block once (heights below) and this puts them
// on pages of the chosen format: items that do not fit move on, to the next column or to an
// additional page. A format, column or text change measures and paginates again.

/** The logical page width in CSS pixels; the page is scaled to the screen or the paper. */
export const PAGE_W = 800;
const PAGE_PAD = 24; // the page's margin around the panel
const PANEL_PAD_X = 32;
const PANEL_PAD_Y = 28;
const FOOTER = 22; // room for the page number
export const COLUMN_GAP = 36;

export interface PageGeometry {
  width: number;
  height: number;
  /** The panel's inner box (where the texts go). */
  contentWidth: number;
  /** The height of a column on a page without the title. */
  columnHeight: number;
  columnWidth: number;
  columns: 1 | 2;
  pad: number;
  panelPadX: number;
  panelPadY: number;
}

export function geometry(format: MenuFormat, columns: 1 | 2): PageGeometry {
  const mm = formatMm(format);
  const height = Math.round((PAGE_W * mm.h) / mm.w);
  const contentWidth = PAGE_W - 2 * PAGE_PAD - 2 * PANEL_PAD_X;
  return {
    width: PAGE_W,
    height,
    contentWidth,
    columnHeight: height - 2 * PAGE_PAD - 2 * PANEL_PAD_Y - FOOTER,
    columnWidth: (contentWidth - COLUMN_GAP * (columns - 1)) / columns,
    columns,
    pad: PAGE_PAD,
    panelPadX: PANEL_PAD_X,
    panelPadY: PANEL_PAD_Y,
  };
}

export interface MeasuredSection {
  id: number;
  /** The category's heading, with its spacing. */
  headingHeight: number;
  /** Each item's height with its spacing (the last one includes the gap to the next category). */
  items: number[];
}

/** A category's heading and the items from..to (exclusive) that sit in one column of one page. */
export interface Slice {
  sectionId: number;
  from: number;
  to: number;
  /** The category went on from an earlier column or page (its heading is shown again). */
  continued: boolean;
}

export interface Page {
  /** One list of slices per column. */
  columns: Slice[][];
}

/**
 * Fills the columns page after page. The title takes `titleHeight` from the first page. A heading
 * never sits alone at the bottom of a column (it moves on with its first item), and a block taller
 * than a whole column is placed anyway (the page clips it) so nothing is lost or loops.
 */
export function paginate(
  sections: MeasuredSection[],
  columns: 1 | 2,
  columnHeight: number,
  titleHeight: number,
): Page[] {
  const pages: Page[] = [];
  let page = 0;
  let col = 0;
  let used = 0;
  const capOf = (p: number) => (p === 0 ? Math.max(0, columnHeight - titleHeight) : columnHeight);
  const slot = () => {
    while (pages.length <= page)
      pages.push({ columns: Array.from({ length: columns }, () => [] as Slice[]) });
    return pages[page]!.columns[col]!;
  };
  const next = () => {
    col++;
    if (col === columns) {
      col = 0;
      page++;
    }
    used = 0;
  };
  slot();
  for (const s of sections) {
    let i = 0;
    let continued = false;
    while (i < s.items.length) {
      const free = capOf(page) - used;
      if (used > 0 && s.headingHeight + s.items[i]! > free) {
        next();
        slot();
        continue;
      }
      let h = s.headingHeight;
      let j = i;
      while (j < s.items.length && (j === i || h + s.items[j]! <= free)) {
        h += s.items[j]!;
        j++;
      }
      slot().push({ sectionId: s.id, from: i, to: j, continued });
      used += h;
      i = j;
      continued = true;
      if (i < s.items.length) {
        next();
        slot();
      }
    }
  }
  return pages.length ? pages : [{ columns: Array.from({ length: columns }, () => []) }];
}
