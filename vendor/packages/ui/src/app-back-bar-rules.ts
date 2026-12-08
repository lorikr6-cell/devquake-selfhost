// Pure helpers of the app back bar (app-back-bar.tsx), tested in apps/host.

/** A page title without the app's and DevQuake's own names ("Manual | Canteen | DevQuake" → "Manual"). */
export function pageName(title: string, appTitle: string): string {
  return (
    title
      .split(/\s[|–—·-]\s/)
      .map((part) => part.trim())
      .find((part) => part && part !== appTitle && !/devquake/i.test(part)) ?? ''
  );
}

/** "my-pets/new" → "My pets": the fallback when the page has no title of its own. */
export function humanize(path: string): string {
  const last = path.split('/').filter(Boolean).at(-1) ?? '';
  const text = decodeURIComponent(last).replace(/[-_]+/g, ' ').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/**
 * The app's own path (without language prefix) from the address in the browser. `usePathname()` can answer an internal
 * address of the host's rewrite ("/plugin-host/<app>/…") after a client-side navigation, so the bar reads the real
 * address and, to be safe, removes that prefix.
 */
export function appPath(pathname: string): string {
  const internal = pathname.match(/^\/plugin-host\/[^/]+(\/.*)?$/);
  const path = internal ? (internal[1] ?? '/') : pathname;
  const lang = path.match(/^\/([a-z]{2})(?=\/|$)(.*)$/);
  return lang && ['en', 'de', 'ro', 'hu', 'it', 'es'].includes(lang[1]!)
    ? lang[2] || '/'
    : path || '/';
}
