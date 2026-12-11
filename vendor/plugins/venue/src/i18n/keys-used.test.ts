import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FALLBACK_MESSAGES } from './index';

// Every text key written as a literal in the code must exist as a TEXT in the English catalog (the other
// languages are checked against English by catalog.test.ts). It catches a key that was never added, and a
// key that names a whole group of texts (the Hygiene button once showed "hygiene.preset").

const SRC = join(__dirname, '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'i18n' || name === 'fonts' ? [] : files(p);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|generated)\./.test(name) ? [p] : [];
  });
}

function lookup(path: string): unknown {
  let node: unknown = FALLBACK_MESSAGES;
  for (const part of path.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

/** A translator bound to a name from `position` on (a file may bind `t` again in another component). */
interface Binding {
  name: string;
  ns: string;
  position: number;
}

/** `const tg = useT('gift')` / `translator(locale, 'gift')` → { tg, 'gift' } ('' = no namespace). */
function bindings(code: string): Binding[] {
  const re =
    /\b(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useT|translator)\(((?:[^()]|\([^()]*\))*)\)/g;
  return [...code.matchAll(re)].map((m) => ({
    name: m[1]!,
    // The last string literal is the namespace; `useT()` and `translator(localeOf(ctx))` have none.
    ns: [...m[2]!.matchAll(/'([\w.]+)'/g)].pop()?.[1] ?? '',
    position: m.index!,
  }));
}

describe('text keys used in the code', () => {
  it('all exist in the English catalog as texts', () => {
    const problems: string[] = [];
    for (const file of files(SRC)) {
      const code = readFileSync(file, 'utf8');
      const bound = bindings(code);
      for (const name of new Set(bound.map((x) => x.name))) {
        const calls = code.matchAll(new RegExp(`(?<![\\w.])${name}\\(\\s*'([\\w.]+)'`, 'g'));
        for (const c of calls) {
          // The nearest binding of this name before the call.
          const ns = bound.filter((x) => x.name === name && x.position < c.index!).pop()?.ns;
          if (ns === undefined) continue;
          const key = ns ? `${ns}.${c[1]}` : c[1]!;
          if (typeof lookup(key) !== 'string')
            problems.push(`${file.slice(SRC.length + 1)}: ${name}('${c[1]}') → ${key}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
