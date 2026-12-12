import type { Translate } from '@devquake/ui';
import { SETTINGS_LINKS, isCurrent } from '../lib/nav';
import { SettingsRail } from './settings-rail';

/**
 * The pages of the Settings area (the owner's only: every page it sits on checks the owner itself). On a wide
 * screen they are a floating menu on the left, collapsed to icons until opened, with the page being shown
 * marked; on a narrow screen they are the row of tabs. Never printed (the table stickers print from one of its
 * pages).
 */
export function SettingsNav({ t, current }: { t: Translate; current: string }) {
  return (
    <SettingsRail
      label={t('nav.settings')}
      openLabel={t('nav.sidebarOpen')}
      closeLabel={t('nav.sidebarClose')}
      items={SETTINGS_LINKS.map(([href, key, icon]) => ({
        href,
        icon,
        label: t(key),
        current: isCurrent(href, current),
      }))}
    />
  );
}
