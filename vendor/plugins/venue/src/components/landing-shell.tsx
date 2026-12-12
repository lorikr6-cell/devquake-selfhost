import type { ReactNode } from 'react';
import type { PluginContext } from '@devquake/plugin-sdk';
import { LanguagePicker, Link } from '@devquake/ui';
import type { Locale } from '@devquake/ui';
import { translator } from '../i18n';
import type { Palette } from '../lib/landing';

/**
 * The frame of every venue page screen: DevQuake's app bar is hidden while it is shown (the language picker and, for the
 * owner, the way back to the editor stay) and the content sits on the page's theme colours.
 */
export function LandingShell({
  ctx,
  locale,
  p,
  isOwner,
  editLabel,
  children,
}: {
  ctx: PluginContext;
  locale: Locale;
  p: Palette;
  isOwner: boolean;
  editLabel: string;
  children: ReactNode;
}) {
  void ctx;
  return (
    <>
      <style>{'header[data-app-toolbar]{display:none}'}</style>
      <div className="mb-3 flex items-center justify-end gap-3 text-sm">
        {isOwner ? (
          <Link href="/landing" className="mr-auto underline">
            {editLabel}
          </Link>
        ) : null}
        <LanguagePicker label={translator(locale)('nav.language')} />
      </div>
      <div
        className="-mx-4 space-y-8 px-4 py-8 sm:mx-0 sm:rounded-2xl sm:px-8"
        style={{ background: p.bg, color: p.fg }}
      >
        {children}
      </div>
    </>
  );
}
