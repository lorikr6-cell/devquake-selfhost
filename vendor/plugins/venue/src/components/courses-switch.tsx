'use client';

import { AutoCheckbox, useT } from '@devquake/ui';
import { call, errorText } from './client';

/** The owner's setting: the waiter sends each course; saves when ticked (rule 13). */
export function CoursesSwitch({ on }: { on: boolean }) {
  const t = useT('courses');
  return (
    <AutoCheckbox
      checked={on}
      label={t('settingLabel')}
      hint={t('settingHint')}
      messages={{ on: t('settingOn'), off: t('settingOff'), failed: t('failed') }}
      onSave={async (next) => {
        try {
          await call('/api/venue/courses', 'PUT', { on: next }, t('failed'));
          return null;
        } catch (err) {
          return errorText(err, t('failed'));
        }
      }}
    />
  );
}
