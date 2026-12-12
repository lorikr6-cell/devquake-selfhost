'use client';

import { useState } from 'react';
import { AutoCheckbox, Link, useT } from '@devquake/ui';
import { call, errorText } from './client';

/**
 * The venue page on the overview: the on/off switch right here (it saves itself, rule 13), the page's address with a
 * link that opens it, and the way to the editor.
 */
export function LandingHome({
  initial,
  url,
  path,
}: {
  initial: boolean;
  url: string;
  path: string;
}) {
  const t = useT('landing');
  const [on, setOn] = useState(initial);
  return (
    <section className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('homeTitle')}</h2>
      <AutoCheckbox
        checked={on}
        label={t('onLabel')}
        hint={t('onHint')}
        messages={{ on: t('onSaved'), off: t('offSaved'), failed: t('failed') }}
        onSave={async (next) => {
          try {
            await call('/api/venue/landing-on', 'PUT', { on: next }, t('failed'));
            setOn(next);
            return null;
          } catch (err) {
            return errorText(err, t('failed'));
          }
        }}
      />
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {on ? (
          <>
            <a href={path} className="font-medium text-quake underline">
              {t('homeOpen')}
            </a>
            <span className="text-ink/60 dark:text-paper/60">{url}</span>
          </>
        ) : null}
        <Link href="/landing" className="font-medium text-quake underline">
          {t('homeEdit')}
        </Link>
      </p>
    </section>
  );
}
