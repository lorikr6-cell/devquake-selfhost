import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LOCALES } from '@devquake/ui';
import plugin from '../index';
import { appMessages } from '../i18n';
import { HELP_GROUPS, HELP_NOT_NEEDED, HELP_SECTIONS } from './help';
import { HELP_SHOT_LOADERS, HELP_SHOT_SIZES } from './help-shots.generated';

const pages = Object.keys(plugin.pages ?? {});

describe('the user manual', () => {
  it('has a section for every page of the app', () => {
    const covered = new Set(HELP_SECTIONS.flatMap((s) => s.covers));
    const missing = pages.filter((p) => !covered.has(p) && !HELP_NOT_NEEDED.includes(p));
    expect(
      missing,
      `add these pages to a section in lib/help.ts (and its text and picture)`,
    ).toEqual([]);
  });

  it('covers only pages that exist', () => {
    const known = new Set(pages);
    const unknown = HELP_SECTIONS.flatMap((s) => s.covers).filter((p) => !known.has(p));
    expect(unknown).toEqual([]);
  });

  it('has unique sections in known groups, each with a picture', () => {
    const ids = HELP_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of HELP_SECTIONS) {
      expect(HELP_GROUPS).toContain(s.group);
      expect(HELP_SHOT_LOADERS[s.shot], `picture ${s.shot}`).toBeTypeOf('function');
      expect(HELP_SHOT_SIZES[s.shot]).toBeTruthy();
    }
  });

  it('has no picture that no section shows', () => {
    const used = new Set(HELP_SECTIONS.map((s) => s.shot));
    expect(Object.keys(HELP_SHOT_LOADERS).filter((n) => !used.has(n))).toEqual([]);
    expect(readdirSync(join(__dirname, '..', 'help-shots')).length).toBe(
      Object.keys(HELP_SHOT_LOADERS).length,
    );
  });

  it('has a title and a text for every section in every language', () => {
    for (const l of LOCALES) {
      const manual = appMessages(l).manual as {
        groups: Record<string, string>;
        sections: Record<string, { title: string; body: string; marks?: Record<string, string> }>;
      };
      for (const g of HELP_GROUPS) expect(manual.groups[g], `${l} group ${g}`).toBeTruthy();
      for (const s of HELP_SECTIONS) {
        expect(manual.sections[s.id]?.title, `${l} ${s.id} title`).toBeTruthy();
        expect(manual.sections[s.id]?.body, `${l} ${s.id} body`).toBeTruthy();
        // The red numbers on the picture: one line of legend per number, in every language.
        for (let n = 1; n <= s.marks; n++) {
          expect(manual.sections[s.id]?.marks?.[`m${n}`], `${l} ${s.id} mark ${n}`).toBeTruthy();
        }
      }
    }
  });
});
