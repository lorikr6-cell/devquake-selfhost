import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bookingTexts } from './booking';

// Every text the booking pages, the owner's settings and the staff's request panel ask for exists in
// every language, and so does every error the booking code answers with.

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const guestSource = [
  '../components/booking-form.tsx',
  '../components/booking-status.tsx',
  '../components/booking-settings.tsx',
  '../pages/book.tsx',
  '../pages/booking.tsx',
]
  .map(read)
  .join('\n');
const staffSource = read('../components/booking-requests.tsx');
const apiSource = read('../api/book.ts') + read('../api/booking.ts');

const leaf = (tree: unknown, path: string[]): unknown =>
  path.reduce<unknown>(
    (node, key) =>
      node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined,
    tree,
  );

describe('booking texts', () => {
  const used = [...guestSource.matchAll(/\bt\('([a-zA-Z.]+)'/g)].map((m) => m[1]!);
  const staff = [...staffSource.matchAll(/\bt\('([a-zA-Z.]+)'/g)]
    .map((m) => m[1]!)
    // `failed` and `people` are the reservations page's own texts, not added here.
    .filter((k) => k !== 'failed' && k !== 'people');
  const errors = [...apiSource.matchAll(/fail\(\d+, '([a-zA-Z]+)'\)/g)].map((m) => m[1]!);
  // The booking page picks its state texts by the reservation's status.
  const statuses = ['requested', 'booked', 'seated', 'cancelled', 'no_show', 'declined'];

  it('finds what the code uses', () => {
    expect(used.length).toBeGreaterThan(30);
    expect(staff).toContain('requestsTitle');
    expect(errors).toContain('bookingClosed');
  });
  it.each(Object.keys(bookingTexts))('has every text in %s', (locale) => {
    const tree = (bookingTexts as Record<string, Record<string, unknown>>)[locale]!;
    const own = [...new Set(used)].filter((k) => !k.includes('${'));
    expect(own.filter((k) => typeof leaf(tree.booking, k.split('.')) !== 'string')).toEqual([]);
    expect(
      [...new Set(staff)].filter((k) => typeof leaf(tree.reservations, k.split('.')) !== 'string'),
    ).toEqual([]);
    for (const s of statuses) {
      expect(typeof leaf(tree.booking, ['state', s])).toBe('string');
      expect(typeof leaf(tree.booking, ['stateHint', s])).toBe('string');
    }
    for (const k of [
      'bookingBad',
      'bookingPast',
      'bookingFar',
      'bookingParty',
      'bookingPhone',
      'bookingBusy',
      'bookingTooMany',
      'bookingFinal',
      ...errors,
    ].filter(
      (k) => k !== 'crossSite' && k !== 'unavailable' && k !== 'notFound' && k !== 'generic',
    ))
      expect(typeof leaf(tree.errors, [k]), k).toBe('string');
    expect(typeof leaf(tree.reservations, ['status', 'requested'])).toBe('string');
    expect(typeof leaf(tree.reservations, ['status', 'declined'])).toBe('string');
  });
});
