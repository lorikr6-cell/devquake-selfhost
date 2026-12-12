'use client';

import { useEffect, useState } from 'react';
import { Link } from '@devquake/ui';

export interface RailItem {
  href: string;
  icon: string;
  label: string;
  current: boolean;
  /** A count shown on the item (open requests), when above 0. */
  badge?: number;
}

const STORAGE_KEY = 'venue.sidebar.open';
// Widths in rem: the rail (collapsed to icons, or open with the names) and its gap from the screen's edge.
const COLLAPSED_REM = 3;
const OPEN_REM = 12;
const EDGE_REM = 0.75;

/**
 * The floating side menu of an area with several pages. Wide screens (md and up): fixed on the left, collapsed to
 * icons by default, opened with the button (the choice is remembered in this browser). It never covers the page:
 * while it is shown the page's column gets just enough room on its left (a style rule; nothing moves when the
 * screen is wide enough to have the room already). Narrow screens: the row of tabs. The page being shown is
 * marked in both.
 */
export function SettingsRail({
  label,
  openLabel,
  closeLabel,
  items,
}: {
  label: string;
  openLabel: string;
  closeLabel: string;
  items: RailItem[];
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      /* no storage: stays collapsed */
    }
  }, []);
  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  }
  const width = open ? OPEN_REM : COLLAPSED_REM;
  // The page column (max-w-4xl = 56rem, centred) needs the rail's width plus a gap on its left; the free margin
  // beside it is (100vw - 56rem) / 2.
  const room = `max(1.5rem, calc(${width + EDGE_REM + 1}rem - max(0px, (100vw - 56rem) / 2)))`;

  return (
    <>
      <style>{`@media screen and (min-width: 768px) { main[class] { padding-left: ${room}; } }`}</style>
      <nav
        aria-label={label}
        className="flex flex-wrap gap-2 border-b border-ink/10 pb-3 text-sm md:hidden print:hidden dark:border-paper/10"
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.current ? 'page' : undefined}
            className={
              item.current
                ? 'rounded-md bg-quake px-3 py-1.5 font-medium text-white'
                : 'rounded-md border border-ink/20 px-3 py-1.5 hover:bg-ink/5 dark:border-paper/20 dark:hover:bg-paper/10'
            }
          >
            {item.label}
            {item.badge ? ` (${item.badge})` : ''}
          </Link>
        ))}
      </nav>
      <nav
        aria-label={label}
        style={{ width: `${width}rem`, left: `${EDGE_REM}rem` }}
        className="fixed top-40 z-20 hidden flex-col gap-1 rounded-xl border border-ink/10 bg-paper/95 p-1.5 shadow-lg backdrop-blur transition-[width] duration-150 md:flex print:hidden dark:border-paper/10 dark:bg-ink/95"
      >
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label={open ? closeLabel : openLabel}
          title={open ? closeLabel : openLabel}
          className="flex h-9 items-center justify-center rounded-lg text-lg hover:bg-ink/5 dark:hover:bg-paper/10"
        >
          <span aria-hidden="true">{open ? '«' : '»'}</span>
        </button>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            aria-label={item.label}
            aria-current={item.current ? 'page' : undefined}
            className={`flex h-9 items-center gap-2 overflow-hidden whitespace-nowrap rounded-lg px-2 ${
              item.current
                ? 'bg-quake font-medium text-white'
                : 'hover:bg-ink/5 dark:hover:bg-paper/10'
            }`}
          >
            <span aria-hidden="true" className="w-5 shrink-0 text-center">
              {item.icon}
            </span>
            {open ? <span className="truncate">{item.label}</span> : null}
            {item.badge ? (
              <span className="rounded-full bg-quake px-1.5 text-xs text-white">{item.badge}</span>
            ) : null}
          </Link>
        ))}
      </nav>
    </>
  );
}
