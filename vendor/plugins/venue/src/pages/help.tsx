import type { PluginPageProps } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { HELP_GROUPS, HELP_SECTIONS } from '../lib/help';
import { HELP_SHOT_SIZES } from '../lib/help-shots.generated';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('help.title') };
}

const STEPS = [
  's1',
  's2',
  's3',
  's4',
  's5',
  's6',
  's8',
  's9',
  's10',
  's11',
  's12',
  's13',
  's14',
  's15',
  's16',
  's17',
  's18',
  's19',
  's20',
  's21',
  's22',
  's7',
];

/** The user manual (public): the quick start, then every screen with its picture. */
export default function Help({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx), 'help');
  const m = translator(localeOf(ctx), 'manual');
  return (
    <article className="space-y-8">
      <header className="space-y-4">
        <h1 className="font-display text-3xl font-bold">{t('title')}</h1>
        <p>{t('intro')}</p>
        <p className="text-sm text-ink/70 dark:text-paper/70">{m('apps')}</p>
      </header>

      <nav aria-label={m('contents')} className="space-y-2">
        <h2 className="font-display text-xl font-bold">{m('contents')}</h2>
        <ul className="list-inside list-disc space-y-1 text-sm">
          <li>
            <a href="#quick" className="underline hover:text-quake">
              {m('quick')}
            </a>
          </li>
          {HELP_GROUPS.map((g) => (
            <li key={g}>
              <a href={`#${g}`} className="underline hover:text-quake">
                {m(`groups.${g}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="quick" className="scroll-mt-24 space-y-3">
        <h2 className="font-display text-2xl font-bold">{m('quick')}</h2>
        <ol className="list-inside list-decimal space-y-2">
          {STEPS.map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ol>
      </section>

      <p>{m('screensIntro')}</p>

      {HELP_GROUPS.map((g) => (
        <section key={g} id={g} className="scroll-mt-24 space-y-8">
          <h2 className="font-display text-2xl font-bold">{m(`groups.${g}`)}</h2>
          {HELP_SECTIONS.filter((s) => s.group === g).map((s) => {
            const [w, h] = HELP_SHOT_SIZES[s.shot] ?? [900, 600];
            return (
              <section key={s.id} id={s.id} className="scroll-mt-24 space-y-3">
                <h3 className="font-display text-xl font-semibold">
                  {m(`sections.${s.id}.title`)}
                </h3>
                <p>{m(`sections.${s.id}.body`)}</p>
                {/* The picture is the English screen with sample data; the text above is the description. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/help-shot/${s.shot}`}
                  width={w}
                  height={h}
                  loading="lazy"
                  decoding="async"
                  alt={m(`sections.${s.id}.title`)}
                  style={{ maxWidth: w }}
                  className="h-auto w-full rounded-lg border border-ink/15 shadow-sm dark:border-paper/20"
                />
                {s.marks > 0 ? (
                  <ol className="max-w-3xl list-inside list-decimal space-y-1 text-sm">
                    {Array.from({ length: s.marks }, (_, i) => (
                      <li key={i}>{m(`sections.${s.id}.marks.m${i + 1}`)}</li>
                    ))}
                  </ol>
                ) : null}
              </section>
            );
          })}
        </section>
      ))}
    </article>
  );
}
