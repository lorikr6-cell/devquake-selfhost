import type { ReactNode } from 'react';
import type { PublicMenuData } from './menu-browser';
import { categoryCounts, menuMode, withTable } from '../lib/landing-menu';
import { LandingItems, type ItemGroup, type ItemStyles, type ListItem } from './landing-items';
import type { Skin } from './landing-skin';

type T = (key: string, values?: Record<string, string | number>) => string;

/** The menu's items for the page, each with what it is made of (names only), when its recipe is known. */
export const listItems = (
  menu: PublicMenuData,
  names: Map<number, string[]>,
  categoryId?: number,
): ListItem[] =>
  menu.items
    .filter((i) => categoryId === undefined || i.categoryId === categoryId)
    .map((i) => ({
      id: i.id,
      name: i.name,
      description: i.description,
      priceMinor: i.priceMinor,
      wasMinor: i.wasMinor,
      allergens: i.allergens,
      available: i.available,
      ingredients: names.get(i.id) ?? [],
    }));

/** The items grouped by category (a heading each) when there are several categories, else one plain list. */
export function groupsOf(menu: PublicMenuData, items: ListItem[]): ItemGroup[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const groups = menu.categories
    .map((c) => ({
      title: c.name,
      items: menu.items
        .filter((m) => m.categoryId === c.id)
        .map((m) => byId.get(m.id))
        .filter((x): x is ListItem => !!x),
    }))
    .filter((g) => g.items.length > 0);
  return groups.length > 1 ? groups : [{ title: null, items: groups[0]?.items ?? [] }];
}

/**
 * The menu on the venue page: a few items (up to FEW_ITEMS) are listed at once without a search field; more are shown as
 * categories (each with its number of items) that open their own page; more items in a single category are a list with
 * a search field. In the owner's menu design when they show it on the online menu.
 */
export function LandingMenu({
  menu,
  names,
  slug,
  table,
  orderCode,
  skin,
  t,
}: {
  menu: PublicMenuData;
  names: Map<number, string[]>;
  slug: string;
  /** The table the guest came from: kept in every address of the page. */
  table: string | null;
  /** The table code when guests may order from it. */
  orderCode: string | null;
  skin: Skin;
  t: T;
}) {
  const mode = menuMode(menu.categories, menu.items);
  const counts = categoryCounts(menu.categories, menu.items);
  const items = listItems(menu, names);
  let body: ReactNode;
  if (mode === 'categories')
    body = (
      <ul className="space-y-2">
        {counts.map((c) => (
          <li key={c.id}>
            <a
              href={withTable(`/v/${slug}/c/${c.id}`, table)}
              className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-medium"
              style={skin.styles.card}
            >
              <span>
                {c.name} <span style={skin.styles.muted}>({c.count})</span>
              </span>
              <span aria-hidden style={skin.styles.accent}>
                →
              </span>
            </a>
          </li>
        ))}
      </ul>
    );
  else
    body = (
      <LandingItems
        groups={groupsOf(menu, items)}
        currency={menu.currency}
        decimals={menu.decimals}
        styles={skin.styles}
        code={orderCode}
        search={mode === 'searchList'}
      />
    );
  return (
    <section className="mx-auto max-w-2xl space-y-3">
      {skin.wrap(
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">{t('menuTitle')}</h2>
          {body}
        </div>,
      )}
      <p>
        <a
          href={withTable(`/v/${slug}/menu`, table)}
          className="font-medium underline"
          style={skin.styles.accent}
        >
          {t('fullMenu')} →
        </a>
      </p>
    </section>
  );
}

export type { ItemStyles };
