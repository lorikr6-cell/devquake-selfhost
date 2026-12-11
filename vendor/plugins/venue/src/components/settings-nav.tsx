import { Link } from '@devquake/ui';
import type { Translate } from '@devquake/ui';
import { SETTINGS_LINKS, isCurrent } from '../lib/nav';

/**
 * The tabs of the Settings area (the owner's only: every page it sits on checks the owner itself). Never printed
 * (the table stickers print from one of its pages).
 */
export function SettingsNav({ t, current }: { t: Translate; current: string }) {
  return (
    <nav
      aria-label={t('nav.settings')}
      className="flex flex-wrap gap-2 border-b border-ink/10 pb-3 text-sm print:hidden dark:border-paper/10"
    >
      {SETTINGS_LINKS.map(([href, key]) => {
        const on = isCurrent(href, current);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? 'page' : undefined}
            className={
              on
                ? 'rounded-md bg-quake px-3 py-1.5 font-medium text-white'
                : 'rounded-md border border-ink/20 px-3 py-1.5 hover:bg-ink/5 dark:border-paper/20 dark:hover:bg-paper/10'
            }
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
