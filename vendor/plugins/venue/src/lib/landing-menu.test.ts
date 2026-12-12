import { describe, expect, it } from 'vitest';
import {
  FEW_ITEMS,
  categoryCounts,
  menuMode,
  needsSearch,
  neighbours,
  withTable,
} from './landing-menu';

const cats = [
  { id: 1, name: 'Coffee' },
  { id: 2, name: 'Cakes' },
  { id: 3, name: 'Empty' },
];
const items = (n: number, cat = 1) => Array.from({ length: n }, () => ({ categoryId: cat }));

describe('the menu on the venue page', () => {
  it('lists a few items, groups many by category', () => {
    expect(menuMode(cats, items(FEW_ITEMS))).toBe('list');
    expect(menuMode(cats, [...items(5), ...items(3, 2)])).toBe('categories');
    expect(menuMode(cats, items(FEW_ITEMS + 1))).toBe('searchList');
    expect(menuMode(cats, [])).toBe('list');
  });
  it('counts the items of each category and drops the empty ones', () => {
    expect(categoryCounts(cats, [...items(5), ...items(3, 2)])).toEqual([
      { id: 1, name: 'Coffee', count: 5 },
      { id: 2, name: 'Cakes', count: 3 },
    ]);
  });
  it('shows the search field only above the limit', () => {
    expect(needsSearch(FEW_ITEMS)).toBe(false);
    expect(needsSearch(FEW_ITEMS + 1)).toBe(true);
  });
  it('finds the neighbours of a category', () => {
    const c = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(neighbours(c, 1)).toEqual({ prev: null, next: 2 });
    expect(neighbours(c, 2)).toEqual({ prev: 1, next: 3 });
    expect(neighbours(c, 3)).toEqual({ prev: 2, next: null });
    expect(neighbours(c, 9)).toEqual({ prev: null, next: null });
  });
  it('keeps the table in the address', () => {
    expect(withTable('/v/cafe', 'ABC123')).toBe('/v/cafe?t=ABC123');
    expect(withTable('/v/cafe', null)).toBe('/v/cafe');
  });
});
