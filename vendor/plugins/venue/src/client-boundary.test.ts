// A server page or API may render a client component, but calling a function exported by a 'use client' file throws
// on the server (it took the venue's menu pages down when takeaway was on, fixed in 0.117.0). Types and components
// (capitalised) are fine.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = dirname(fileURLToPath(import.meta.url));
const read = (file: string) => readFileSync(file, 'utf8');
const isClient = (code: string) =>
  /^\s*(\/\/.*\n|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/.test(code);
const files = (dir: string): string[] =>
  readdirSync(join(src, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .map((f) => join(src, dir, f));

function resolveImport(from: string, spec: string): string | null {
  for (const ext of ['.tsx', '.ts']) {
    const file = resolve(dirname(from), spec + ext);
    try {
      read(file);
      return file;
    } catch {
      // try the next ending
    }
  }
  return null;
}

describe('server code', () => {
  it('never takes a plain function from a client file', () => {
    const wrong: string[] = [];
    for (const file of ['pages', 'api', 'lib', 'components'].flatMap(files)) {
      const code = read(file);
      if (isClient(code)) continue;
      for (const [, names, spec] of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*'(\.[^']*)'/g)) {
        const target = resolveImport(file, spec!);
        if (!target || !isClient(read(target))) continue;
        for (const name of names!.split(',').map((n) => n.trim()))
          if (/^[a-z]/.test(name) && !name.startsWith('type '))
            wrong.push(`${file.slice(src.length + 1)} imports ${name} from ${spec}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
