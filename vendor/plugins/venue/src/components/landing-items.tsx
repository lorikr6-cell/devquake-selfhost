'use client';

import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useT } from '@devquake/ui';
import { changeQty } from '../lib/landing-cart';
import { formatMinor, allergensOf } from '../lib/model';
import { useCart } from './use-cart';

export interface ListItem {
  id: number;
  name: string;
  description: string | null;
  priceMinor: number;
  wasMinor?: number | null;
  allergens: number;
  available: boolean;
  /** The names of what it is made of (from its recipe); empty when there is no recipe. */
  ingredients: string[];
}

export interface ItemGroup {
  /** A heading (a category's name), or null for one plain list. */
  title: string | null;
  items: ListItem[];
}

export interface ItemStyles {
  card: CSSProperties;
  muted: CSSProperties;
  accent: CSSProperties;
}

/**
 * Items of the venue page: with a search field only when asked (a category with more than a few items), and with
 * − / + for the guest's order only when the page carries a table whose guests may order (`code`).
 */
export function LandingItems({
  groups,
  currency,
  decimals,
  styles,
  code,
  search,
  sticky,
}: {
  groups: ItemGroup[];
  currency: string;
  decimals: number;
  styles: ItemStyles;
  /** The table the guest came from, when they may order; null otherwise. */
  code: string | null;
  search: boolean;
  /** Keeps the search field at the top of the screen while the guest scrolls; the colour it sits on. */
  sticky?: string;
}) {
  const t = useT('landing');
  const to = useT('order');
  const tr = useT();
  const [q, setQ] = useState('');
  const [cart, save] = useCart(code);
  const query = q.trim().toLowerCase();
  const shown = groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          !query ||
          i.name.toLowerCase().includes(query) ||
          (i.description ?? '').toLowerCase().includes(query),
      ),
    }))
    .filter((g) => g.items.length > 0);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  return (
    <div className="space-y-4">
      {search ? (
        <div
          className={sticky ? 'sticky top-0 z-20 -mx-1 px-1 py-2' : ''}
          style={sticky ? { background: sticky } : undefined}
        >
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('searchItems')}
            aria-label={t('searchItems')}
            className="block w-full rounded-full border border-current/30 bg-transparent px-4 py-2"
          />
        </div>
      ) : null}
      {shown.length === 0 ? <p style={styles.muted}>{t('itemsNone')}</p> : null}
      {shown.map((g, gi) => (
        <div key={g.title ?? gi} className="space-y-2 rounded-xl border p-4" style={styles.card}>
          {g.title ? (
            <h3 className="font-semibold" style={styles.accent}>
              {g.title}
            </h3>
          ) : null}
          <ul className="space-y-3">
            {g.items.map((i) => (
              <li key={i.id} className={i.available ? '' : 'opacity-50'}>
                <div className="flex items-baseline justify-between gap-3">
                  <span>
                    <span className="font-medium">{i.name}</span>
                    {i.available ? null : (
                      <span className="ml-2 text-sm">{tr('menu.soldOut')}</span>
                    )}
                  </span>
                  <span className="whitespace-nowrap font-medium tabular-nums">
                    {i.wasMinor ? (
                      <s className="mr-1 text-sm font-normal" style={styles.muted}>
                        {formatMinor(i.wasMinor, decimals)}
                      </s>
                    ) : null}
                    {money(i.priceMinor)}
                  </span>
                </div>
                {i.description ? (
                  i.ingredients.length === 0 ? (
                    // No recipe to list: the description alone, with a little flourish.
                    <p className="font-display mt-0.5 text-sm italic" style={styles.muted}>
                      <span aria-hidden style={styles.accent}>
                        ✦{' '}
                      </span>
                      {i.description}
                    </p>
                  ) : (
                    <p className="text-sm" style={styles.muted}>
                      {i.description}
                    </p>
                  )
                ) : null}
                {i.ingredients.length > 0 ? (
                  <p className="text-sm" style={styles.muted}>
                    <span className="font-medium">{t('madeWithItems')}</span>{' '}
                    {i.ingredients.join(', ')}
                  </p>
                ) : null}
                {i.allergens ? (
                  <p className="text-xs" style={styles.muted}>
                    {tr('publicMenu.allergens')}{' '}
                    {allergensOf(i.allergens)
                      .map((a) => tr(`menu.allergens.${a}`))
                      .join(', ')}
                  </p>
                ) : null}
                {code && i.available ? (
                  <p className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={to('less', { name: i.name })}
                      disabled={!cart[i.id]?.qty}
                      onClick={() => save(changeQty(cart, i.id, -1))}
                      className="size-8 rounded-full border border-current/30 disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="w-5 text-center tabular-nums">{cart[i.id]?.qty ?? 0}</span>
                    <button
                      type="button"
                      aria-label={to('more', { name: i.name })}
                      onClick={() => save(changeQty(cart, i.id, 1))}
                      className="size-8 rounded-full border border-current/30"
                    >
                      +
                    </button>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
