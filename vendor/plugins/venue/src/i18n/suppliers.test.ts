import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { supplierTexts } from './suppliers';

// Every text the suppliers page asks for exists in every language (the catalog test only compares the
// languages with each other, so a key missing from all of them would pass it).

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read('../components/suppliers-manager.tsx') + read('../pages/suppliers.tsx');

const leaf = (tree: unknown, path: string[]): unknown =>
  path.reduce<unknown>(
    (node, key) =>
      node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined,
    tree,
  );

describe('suppliers texts', () => {
  const direct = [...source.matchAll(/\bt\('([a-zA-Z.]+)'/g)].map((m) => m[1]!);
  const full = [...source.matchAll(/\bt\('suppliers\.([a-zA-Z.]+)'/g)].map((m) => m[1]!);
  const keys = [...new Set([...direct.filter((k) => !k.startsWith('suppliers.')), ...full])];

  it('finds the keys the page uses', () => {
    expect(keys.length).toBeGreaterThan(30);
  });
  it.each(Object.keys(supplierTexts))('has every used key in %s', (locale) => {
    const tree = (supplierTexts as Record<string, Record<string, unknown>>)[locale]!.suppliers;
    const missing = keys.filter((k) => typeof leaf(tree, k.split('.')) !== 'string');
    expect(missing).toEqual([]);
  });
  it('has every status', () => {
    for (const s of ['draft', 'sent', 'received', 'cancelled'])
      expect(
        leaf((supplierTexts.en as Record<string, unknown>).suppliers, ['status', s]),
      ).toBeTypeOf('string');
  });
});
