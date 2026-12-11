import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clockTexts } from './clock';

// Every text the clock page and its CSV ask for, and every error its code throws, exists in every language.

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const view = read('../components/clock-view.tsx') + read('../pages/clock.tsx');
const csv = read('../api/floor-hours-csv.ts');
const server = [
  '../lib/clock-data.ts',
  '../api/floor-clock.ts',
  '../api/floor-hours.ts',
  '../api/floor-hour.ts',
]
  .map(read)
  .join('\n');

const leaf = (tree: unknown, path: string[]): unknown =>
  path.reduce<unknown>(
    (node, key) =>
      node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined,
    tree,
  );

describe('clock texts', () => {
  const direct = [...view.matchAll(/\bt\('([a-zA-Z]+)'/g)].map((m) => m[1]!);
  const full = [...(view + csv).matchAll(/\bt\('clock\.([a-zA-Z]+)'/g)].map((m) => m[1]!);
  const keys = [...new Set([...direct, ...full, 'floorLink'])];
  const errorKeys = [
    ...new Set([...server.matchAll(/HttpError\(\d+, '([a-zA-Z]+)'/g)].map((m) => m[1]!)),
  ];

  it('finds the keys the page uses', () => {
    expect(keys.length).toBeGreaterThan(30);
    expect(errorKeys).toContain('alreadyClockedIn');
  });
  it.each(Object.keys(clockTexts))('has every used key in %s', (locale) => {
    const tree = (clockTexts as Record<string, Record<string, unknown>>)[locale]!;
    expect(keys.filter((k) => typeof leaf(tree.clock, [k]) !== 'string')).toEqual([]);
    // Errors thrown here are either ours or the app's shared ones (notFound, notManager, generic, ...).
    const own = [
      'alreadyClockedIn',
      'notClockedIn',
      'notStaff',
      'badTime',
      'endBeforeStart',
      'future',
      'tooLong',
    ];
    expect(own.filter((k) => typeof leaf(tree.errors, [k]) !== 'string')).toEqual([]);
  });
});
