'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { parseCart, type Cart } from '../lib/landing-cart';

const EVENT = 'venue-cart';
const key = (code: string) => `venue-cart-${code}`;

/** The guest's order for one table, kept in this browser tab (sessionStorage) so it survives moving between pages. */
export function useCart(code: string | null): [Cart, (next: Cart) => void] {
  const subscribe = useCallback((fn: () => void) => {
    window.addEventListener(EVENT, fn);
    window.addEventListener('storage', fn);
    return () => {
      window.removeEventListener(EVENT, fn);
      window.removeEventListener('storage', fn);
    };
  }, []);
  const raw = useSyncExternalStore(
    subscribe,
    () => (code ? window.sessionStorage.getItem(key(code)) : null),
    () => null,
  );
  const cart = useMemo(() => parseCart(raw), [raw]);
  const save = useCallback(
    (next: Cart) => {
      if (!code) return;
      if (Object.keys(next).length === 0) window.sessionStorage.removeItem(key(code));
      else window.sessionStorage.setItem(key(code), JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    },
    [code],
  );
  return [cart, save];
}
