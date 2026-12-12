// How the venue page shows the menu (pure, tested): a few items are listed at once, many are grouped by category.

/** "A few" items: up to this many are listed without a search field; more get categories and a search. */
export const FEW_ITEMS = 7;

export interface MenuCategory {
  id: number;
  name: string;
}
export interface MenuItemRef {
  categoryId: number;
}

export type MenuMode = 'list' | 'categories' | 'searchList';

/**
 * Up to FEW_ITEMS items in all: the items are listed on the page. More: the categories (with their number of items)
 * lead to their own pages. More items but only one category: a list with a search field.
 */
export function menuMode(
  categories: readonly MenuCategory[],
  items: readonly MenuItemRef[],
): MenuMode {
  if (items.length <= FEW_ITEMS) return 'list';
  const used = new Set(items.map((i) => i.categoryId));
  return categories.filter((c) => used.has(c.id)).length >= 2 ? 'categories' : 'searchList';
}

/** The categories that have items, with how many, in the menu's order. */
export function categoryCounts(
  categories: readonly MenuCategory[],
  items: readonly MenuItemRef[],
): { id: number; name: string; count: number }[] {
  return categories
    .map((c) => ({
      id: c.id,
      name: c.name,
      count: items.filter((i) => i.categoryId === c.id).length,
    }))
    .filter((c) => c.count > 0);
}

/** A category's own page has a search field only when it holds more than FEW_ITEMS items. */
export const needsSearch = (count: number) => count > FEW_ITEMS;

/** The categories before and after one, for the page's back-and-forth links (null at the ends). */
export function neighbours(
  counts: readonly { id: number }[],
  id: number,
): { prev: number | null; next: number | null } {
  const i = counts.findIndex((c) => c.id === id);
  if (i < 0) return { prev: null, next: null };
  return { prev: counts[i - 1]?.id ?? null, next: counts[i + 1]?.id ?? null };
}

/** An address on the venue page that keeps the table (`?t=<code>`) a guest came from. */
export const withTable = (path: string, code: string | null) =>
  code ? `${path}?t=${encodeURIComponent(code)}` : path;
