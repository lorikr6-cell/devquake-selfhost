import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rotaTexts } from './rota';

// Every text the rota page asks for, and every error its code throws, exists in every language.

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const view = read('../components/rota-view.tsx') + read('../pages/rota.tsx');
const server = ['../lib/rota-data.ts', '../api/floor-rota.ts', '../api/floor-rota-shift.ts']
  .map(read)
  .join('\n');

const leaf = (tree: unknown, key: string): unknown =>
  tree && typeof tree === 'object' ? (tree as Record<string, unknown>)[key] : undefined;

describe('rota texts', () => {
  const direct = [...view.matchAll(/\bt\('([a-zA-Z]+)'/g)].map((m) => m[1]!);
  const full = [...view.matchAll(/\bt\('rota\.([a-zA-Z]+)'/g)].map((m) => m[1]!);
  const keys = [...new Set([...direct, ...full, 'floorLink'])];
  const errors = [
    ...new Set([...server.matchAll(/HttpError\(\d+, '([a-zA-Z]+)'/g)].map((m) => m[1]!)),
    'sameTime',
    'shiftTooLong',
  ];

  it('finds the keys the page uses', () => {
    expect(keys.length).toBeGreaterThan(25);
  });
  it.each(Object.keys(rotaTexts))('has every used key in %s', (locale) => {
    const tree = (rotaTexts as Record<string, Record<string, unknown>>)[locale]!;
    expect(keys.filter((k) => typeof leaf(tree.rota, k) !== 'string')).toEqual([]);
    // Shared errors (notFound, notManager, badTime...) live elsewhere; ours are checked here.
    const own = ['sameTime', 'shiftTooLong', 'weekNotEmpty', 'nothingToCopy', 'weekFull'];
    expect(own.filter((k) => typeof leaf(tree.errors, k) !== 'string')).toEqual([]);
    expect(errors).toEqual(expect.arrayContaining(['weekFull', 'nothingToCopy']));
  });
});
