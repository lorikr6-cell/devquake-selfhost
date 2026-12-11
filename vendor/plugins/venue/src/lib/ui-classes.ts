// Shared look of the staff area's navigation: links and actions drawn as buttons, big enough to tap on a
// tablet. A plain constant (no 'use client'), so pages and client components can both import it.

export const navButton =
  'inline-flex min-h-10 items-center gap-1.5 rounded-md border border-ink/20 bg-white px-3 py-2 text-sm font-medium hover:bg-ink/5 disabled:opacity-50 dark:border-paper/20 dark:bg-zinc-900 dark:hover:bg-paper/10';

/** The same, filled with the app colour: the state that is switched on. */
export const navButtonOn =
  'inline-flex min-h-10 items-center gap-1.5 rounded-md border border-quake bg-quake/10 px-3 py-2 text-sm font-medium text-quake hover:bg-quake/20 disabled:opacity-50';
