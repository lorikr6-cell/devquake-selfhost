'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { appPath, humanize, pageName } from './app-back-bar-rules';
import { useT } from './i18n-react';
import { BackLink, hasPreviousVisit } from './navigation';

/**
 * The bar under an app's toolbar: a "← Back" that goes to the page the person came from (ADR 0039, `BackLink`), the page's
 * name and the route they are on. It sits inside the sticky toolbar, so it is always in view. It shows only when going back
 * is possible: never on the app's start page (the root), and only when this tab has a page before this one. A popup needs no
 * back button: it is closed.
 */
export function AppBackBar({ appTitle }: { appTitle: string }) {
  const t = useT('common.appBar');
  const pathname = usePathname();
  const [path, setPath] = useState(() => appPath(pathname));
  const [canGoBack, setCanGoBack] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    // The address in the browser is the truth; `pathname` only tells that the page changed.
    const real = appPath(window.location.pathname);
    setPath(real);
    // NavTracker (end of the root layout) records the page after this effect: look at the visit list right after it.
    const timer = setTimeout(() => setCanGoBack(real !== '/' && hasPreviousVisit()), 0);
    const read = () => setName(pageName(document.title, appTitle) || humanize(real));
    read();
    // The title is set by the page after it has rendered.
    const element = document.querySelector('title');
    const observer = new MutationObserver(read);
    if (element) observer.observe(element, { childList: true, characterData: true, subtree: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname, appTitle]);

  if (path === '/' || !canGoBack) return null;
  return (
    <div className="border-t border-ink/10 dark:border-paper/10">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-1.5 text-sm sm:px-6">
        {/* New instance per page: it works out the page before this one when it appears. */}
        <BackLink
          key={path}
          href="/"
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-medium hover:bg-ink/5 hover:text-quake dark:hover:bg-paper/10"
        >
          <span aria-hidden="true">←</span>
          {t('back')}
        </BackLink>
        <span className="min-w-0 flex-1 truncate font-medium" aria-label={t('route')}>
          {name}
        </span>
        <code className="hidden max-w-[40%] shrink-0 truncate text-xs text-ink/50 sm:block dark:text-paper/50">
          {path}
        </code>
      </div>
    </div>
  );
}
