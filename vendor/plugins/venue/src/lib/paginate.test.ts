import { describe, expect, it } from 'vitest';
import { FORMATS } from './design';
import { geometry, paginate, type MeasuredSection } from './paginate';

const section = (id: number, items: number[], headingHeight = 40): MeasuredSection => ({
  id,
  headingHeight,
  items,
});
const flat = (pages: ReturnType<typeof paginate>) =>
  pages.flatMap((p, pi) => p.columns.flatMap((c, ci) => c.map((s) => ({ ...s, pi, ci }))));

describe('geometry', () => {
  it('has the page shape of every format and a column that fits inside', () => {
    for (const f of FORMATS) {
      const g = geometry(f.id, 1);
      expect(g.height).toBeGreaterThan(0);
      expect(g.columnHeight).toBeLessThan(g.height);
    }
    expect(geometry('a4', 1).height).toBe(1131);
    expect(geometry('1:1', 1).height).toBe(800);
    expect(geometry('16:9', 1).height).toBeLessThan(geometry('9:16', 1).height);
  });
  it('splits the width between two columns', () => {
    const one = geometry('a4', 1);
    const two = geometry('a4', 2);
    expect(two.columnWidth * 2 + 36).toBeCloseTo(one.columnWidth, 5);
  });
});

describe('paginate', () => {
  it('keeps a small menu on one page', () => {
    const pages = paginate([section(1, [30, 30]), section(2, [30])], 1, 900, 80);
    expect(pages).toHaveLength(1);
    expect(flat(pages).map((s) => [s.sectionId, s.from, s.to])).toEqual([
      [1, 0, 2],
      [2, 0, 1],
    ]);
  });

  it('adds a page when the items do not fit, repeating the category heading', () => {
    const pages = paginate([section(1, Array(10).fill(100))], 1, 500, 0);
    // heading 40 + 4 items (400) = 440 fits; the 5th (540) does not.
    expect(pages).toHaveLength(3);
    const s = flat(pages);
    expect(s.map((x) => [x.from, x.to, x.continued])).toEqual([
      [0, 4, false],
      [4, 8, true],
      [8, 10, true],
    ]);
  });

  it('counts the title against the first page only', () => {
    const items = [100, 100, 100];
    expect(paginate([section(1, items)], 1, 400, 0)).toHaveLength(1);
    const withTitle = paginate([section(1, items)], 1, 400, 120);
    expect(withTitle).toHaveLength(2);
  });

  it('fills the second column before the next page', () => {
    const pages = paginate([section(1, Array(6).fill(100))], 2, 340, 0);
    // a column takes heading 40 + 3 items; 6 items fill both columns of ONE page.
    expect(pages).toHaveLength(1);
    expect(pages[0]!.columns.map((c) => c.map((s) => s.to - s.from))).toEqual([[3], [3]]);
    expect(paginate([section(1, Array(7).fill(100))], 2, 340, 0)).toHaveLength(2);
  });

  it('never leaves a heading alone at the bottom of a column', () => {
    // 1 fits (40+100), then the next category's heading + first item (140) does not: it moves on.
    const pages = paginate([section(1, [100]), section(2, [100])], 1, 200, 0);
    expect(pages).toHaveLength(2);
    expect(flat(pages).map((s) => [s.sectionId, s.pi])).toEqual([
      [1, 0],
      [2, 1],
    ]);
  });

  it('places a block taller than a column instead of looping, and loses no item', () => {
    const pages = paginate([section(1, [900, 50, 50])], 1, 300, 0);
    const placed = flat(pages).reduce((a, s) => a + (s.to - s.from), 0);
    expect(placed).toBe(3);
  });

  it('puts every item exactly once, in order, for any menu and format', () => {
    const sections = [
      section(1, [60, 80, 50, 90, 70, 120]),
      section(2, [40, 40, 40]),
      section(3, [200, 150, 300, 20], 55),
    ];
    for (const f of FORMATS)
      for (const cols of [1, 2] as const) {
        const g = geometry(f.id, cols);
        const pages = paginate(sections, cols, g.columnHeight, 90);
        const seen: string[] = [];
        for (const p of pages)
          for (const c of p.columns)
            for (const s of c) for (let i = s.from; i < s.to; i++) seen.push(`${s.sectionId}:${i}`);
        expect(seen).toEqual(sections.flatMap((s) => s.items.map((_, i) => `${s.id}:${i}`)));
      }
  });

  it('gives one empty page for an empty menu', () => {
    expect(paginate([], 2, 500, 80)).toEqual([{ columns: [[], []] }]);
  });
});
