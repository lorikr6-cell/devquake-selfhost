import { isLocale } from '@devquake/ui';
import { ownerApi } from '../lib/api';
import { HELP_GROUPS, HELP_SECTIONS } from '../lib/help';
import { QUICK_STEPS } from '../lib/help-quick';
import { localeOf, translator } from '../i18n';

// The user manual's texts for the owner's Windows and Linux apps (device sign-in): the quick start and every
// screen's title, description and numbered legend, in the language of `?lang=` (else the page language). The
// pictures are `/api/help-shot/:name` (an open route, WebP, cached); each section names its `shot`.
// GET /api/app/help?lang=de
export const GET = ownerApi(async ({ request, ctx }) => {
  const asked = new URL(request.url).searchParams.get('lang') ?? '';
  const locale = isLocale(asked) ? asked : localeOf(ctx);
  const t = translator(locale, 'help');
  const m = translator(locale, 'manual');
  return {
    format: 1,
    quick: QUICK_STEPS.map((k) => t(k)),
    groups: HELP_GROUPS.map((g) => ({
      id: g,
      title: m(`groups.${g}`),
      sections: HELP_SECTIONS.filter((s) => s.group === g).map((s) => ({
        id: s.id,
        title: m(`sections.${s.id}.title`),
        body: m(`sections.${s.id}.body`),
        // The picture's name: the apps fetch /api/help-shot/<shot> (an open route) and show it under the text.
        shot: s.shot,
        marks: Array.from({ length: s.marks }, (_, i) => m(`sections.${s.id}.marks.m${i + 1}`)),
      })),
    })),
  };
});
