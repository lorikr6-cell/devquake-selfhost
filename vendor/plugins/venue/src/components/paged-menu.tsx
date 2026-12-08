'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import type { MenuDesign } from '../lib/design';
import { cssFamily, fontStack } from '../lib/menu-fonts';
import { allergensOf, formatMinor } from '../lib/model';
import {
  COLUMN_GAP,
  PAGE_W,
  geometry,
  paginate,
  type MeasuredSection,
  type Page,
} from '../lib/paginate';
import { panelStyle, sheetStyle, type SheetMenu } from './menu-sheet';

/** The gap after the last item of a category (before the next heading). */
const SECTION_GAP = 22;

type Item = SheetMenu['items'][number];

function Title({ menu, design }: { menu: SheetMenu; design: MenuDesign }) {
  return (
    <header style={{ textAlign: 'center', marginBottom: 24 }}>
      <h1 style={{ fontSize: '2.4rem', fontWeight: 700, color: design.accentColor, margin: 0 }}>
        {design.title || menu.name}
      </h1>
      {design.subtitle ? (
        <p style={{ marginTop: 6, fontSize: '1.1rem' }}>{design.subtitle}</p>
      ) : null}
    </header>
  );
}

function Heading({ name, design }: { name: string; design: MenuDesign }) {
  return (
    <h2
      style={{
        fontSize: '1.35rem',
        fontWeight: 700,
        color: design.accentColor,
        borderBottom: `2px solid ${design.accentColor}`,
        paddingBottom: 4,
        marginBottom: 10,
      }}
    >
      {name}
    </h2>
  );
}

function ItemRow({
  item,
  menu,
  design,
  allergenName,
  soldOut,
}: {
  item: Item;
  menu: SheetMenu;
  design: MenuDesign;
  allergenName: (code: string) => string;
  soldOut: string;
}) {
  return (
    <div style={{ marginBottom: 10, opacity: item.available ? 1 : 0.5 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontWeight: 600 }}>{item.name}</span>
        <span
          aria-hidden="true"
          style={{ flex: 1, borderBottom: '1px dotted currentColor', opacity: 0.4 }}
        />
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatMinor(item.priceMinor, menu.decimals)} {menu.currency}
        </span>
      </div>
      {item.description ? (
        <p style={{ fontSize: '.92rem', opacity: 0.85, margin: '2px 0 0' }}>{item.description}</p>
      ) : null}
      {design.showAllergens && item.allergens ? (
        <p style={{ fontSize: '.78rem', opacity: 0.7, margin: '2px 0 0' }}>
          {allergensOf(item.allergens).map(allergenName).join(', ')}
        </p>
      ) : null}
      {item.available ? null : <p style={{ fontSize: '.78rem', margin: 0 }}>{soldOut}</p>}
    </div>
  );
}

interface Measured {
  title: number;
  sections: MeasuredSection[];
}

const CSS = `.paged-frame{margin:0 auto 16px;box-shadow:0 4px 18px rgba(0,0,0,.18);border-radius:6px}
@media print{.paged-measure{display:none!important}.paged-frame{margin:0!important;box-shadow:none!important;border-radius:0!important;break-after:page;page-break-after:always}
.paged-frame:last-child{break-after:auto;page-break-after:auto}}`;

/**
 * The menu as the owner designed it, in pages of the chosen format (page view, print view). The
 * page has a fixed logical width and is scaled to the screen or the paper, so what is on which
 * page does not depend on the device: every block is measured, and the items that do not fit a
 * page go on an additional one. A new format, columns, font or text paginates again at once.
 */
export function PagedMenu({
  menu,
  design,
  backgroundUrl,
  allergenName,
  soldOut,
  fontCss,
  firstPageRef,
  firstPageProps,
  firstPageOverlay,
}: {
  menu: SheetMenu;
  design: MenuDesign;
  backgroundUrl: string | null;
  allergenName: (code: string) => string;
  soldOut: string;
  /** The @font-face rules of the design's font. */
  fontCss: string;
  firstPageRef?: Ref<HTMLDivElement>;
  firstPageProps?: HTMLAttributes<HTMLDivElement>;
  /** Drawn over the first page (the designer's pictures). */
  firstPageOverlay?: ReactNode;
}) {
  const geo = useMemo(
    () => geometry(design.format, design.columns),
    [design.format, design.columns],
  );
  const sections = useMemo(
    () =>
      menu.categories
        .map((c) => ({ c, items: menu.items.filter((i) => i.categoryId === c.id) }))
        .filter((s) => s.items.length),
    [menu],
  );
  const stack = fontStack(design.font);
  const family = cssFamily(design.font);

  const root = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => el.clientWidth > 0 && setScale(el.clientWidth / PAGE_W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Measuring: the same blocks, unscaled and hidden, at the width they will have on the page.
  const titleBox = useRef<HTMLDivElement>(null);
  const measureBox = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const signature = JSON.stringify([
    sections.map((s) => [
      s.c.id,
      s.c.name,
      s.items.map((i) => [i.id, i.name, i.description, i.priceMinor, i.allergens, i.available]),
    ]),
    menu.name,
    menu.currency,
    menu.decimals,
    design.title,
    design.subtitle,
    design.font,
    design.columns,
    design.format,
    design.showAllergens,
    soldOut,
    fontCss.length,
  ]);
  useLayoutEffect(() => {
    let live = true;
    async function run() {
      // Wait for the font's files for the letters used, so the heights are the final ones.
      try {
        const chars = [
          ...new Set(
            sections
              .flatMap((s) => [s.c.name, ...s.items.flatMap((i) => [i.name, i.description ?? ''])])
              .join('') +
              (design.title || menu.name) +
              design.subtitle +
              '0123456789 ,.',
          ),
        ].join('');
        await Promise.all(
          ['400', '700'].map((w) => document.fonts.load(`${w} 16px "${family}"`, chars)),
        );
        await document.fonts.ready;
      } catch {
        // a font that fails to load falls back to the system font; measure what is shown
      }
      if (!live || !titleBox.current || !measureBox.current) return;
      const h = (el: Element | null) => (el ? el.getBoundingClientRect().height : 0);
      const box = measureBox.current;
      setMeasured({
        title: h(titleBox.current),
        sections: sections.map((s) => {
          const items = s.items.map((i) => h(box.querySelector(`[data-k="i:${s.c.id}:${i.id}"]`)));
          items[items.length - 1] = items[items.length - 1]! + SECTION_GAP;
          return {
            id: s.c.id,
            headingHeight: h(box.querySelector(`[data-k="h:${s.c.id}"]`)),
            items,
          };
        }),
      });
    }
    void run();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const pages: Page[] = useMemo(
    () =>
      measured
        ? paginate(measured.sections, geo.columns, geo.columnHeight, measured.title)
        : [{ columns: Array.from({ length: geo.columns }, () => []) }],
    [measured, geo],
  );
  const byId = new Map(sections.map((s) => [s.c.id, s]));
  const text = {
    fontFamily: stack,
    color: design.panel === 'dark' ? '#f5f5f4' : design.textColor,
  } as const;
  const itemProps = { menu, design, allergenName, soldOut };

  return (
    <div ref={root} className="paged-root" style={{ ['--s' as string]: scale } as CSSProperties}>
      <style>{`${fontCss}\n${CSS}`}</style>

      <div
        aria-hidden="true"
        className="paged-measure"
        style={{ position: 'absolute', left: -10000, top: 0, visibility: 'hidden', ...text }}
      >
        <div ref={titleBox} style={{ width: geo.contentWidth, display: 'flow-root' }}>
          <Title menu={menu} design={design} />
        </div>
        <div ref={measureBox} style={{ width: geo.columnWidth }}>
          {sections.map(({ c, items }) => (
            <div key={c.id}>
              <div data-k={`h:${c.id}`} style={{ display: 'flow-root' }}>
                <Heading name={c.name} design={design} />
              </div>
              {items.map((i) => (
                <div key={i.id} data-k={`i:${c.id}:${i.id}`} style={{ display: 'flow-root' }}>
                  <ItemRow item={i} {...itemProps} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {pages.map((page, n) => (
        <div
          key={n}
          {...(n === 0 ? firstPageProps : {})}
          ref={n === 0 ? firstPageRef : undefined}
          className="paged-frame relative overflow-hidden"
          style={{
            width: `calc(var(--s) * ${geo.width}px)`,
            height: `calc(var(--s) * ${geo.height}px - 0.5px)`,
            ...(n === 0 ? firstPageProps?.style : {}),
          }}
        >
          <div
            style={{
              ...sheetStyle(design, backgroundUrl),
              width: geo.width,
              height: geo.height,
              padding: geo.pad,
              boxSizing: 'border-box',
              transform: 'scale(var(--s))',
              transformOrigin: '0 0',
              position: 'relative',
            }}
          >
            <div
              style={{
                ...panelStyle(design),
                position: 'relative',
                height: geo.height - 2 * geo.pad,
                boxSizing: 'border-box',
                padding: `${geo.panelPadY}px ${geo.panelPadX}px`,
                overflow: 'hidden',
              }}
            >
              {n === 0 ? <Title menu={menu} design={design} /> : null}
              <div
                style={{
                  display: 'flex',
                  gap: COLUMN_GAP,
                  height: n === 0 ? undefined : geo.columnHeight,
                  overflow: 'hidden',
                }}
              >
                {page.columns.map((slices, ci) => (
                  <div key={ci} style={{ width: geo.columnWidth, flex: 'none' }}>
                    {slices.map((sl) => {
                      const s = byId.get(sl.sectionId);
                      if (!s) return null;
                      return (
                        <section key={`${sl.sectionId}:${sl.from}`} style={{ marginBottom: 0 }}>
                          <Heading name={s.c.name} design={design} />
                          {s.items.slice(sl.from, sl.to).map((i) => (
                            <div key={i.id}>
                              <ItemRow item={i} {...itemProps} />
                            </div>
                          ))}
                          {sl.to === s.items.length ? (
                            <div style={{ height: SECTION_GAP }} />
                          ) : null}
                        </section>
                      );
                    })}
                  </div>
                ))}
              </div>
              {pages.length > 1 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 8,
                    textAlign: 'center',
                    fontSize: '.75rem',
                    opacity: 0.6,
                  }}
                >
                  {n + 1} / {pages.length}
                </div>
              ) : null}
            </div>
          </div>
          {n === 0 ? firstPageOverlay : null}
        </div>
      ))}
    </div>
  );
}
