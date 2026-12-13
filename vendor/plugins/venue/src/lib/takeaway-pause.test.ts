import { describe, expect, it } from 'vitest';
import { pauseUntil } from './takeaway-pause';

const now = new Date('2026-12-13T22:30:00Z');

describe('pauseUntil', () => {
  it('counts minutes from now', () => {
    expect(pauseUntil('30', now, 'UTC')?.toISOString()).toBe('2026-12-13T23:00:00.000Z');
    expect(pauseUntil('60', now, 'UTC')?.toISOString()).toBe('2026-12-13T23:30:00.000Z');
    expect(pauseUntil('off', now, 'UTC')).toBeNull();
  });

  it('ends at the next local midnight for "until tomorrow"', () => {
    // 23:30 in Budapest: tomorrow starts in half an hour.
    expect(pauseUntil('tomorrow', now, 'Europe/Budapest')?.toISOString()).toBe(
      '2026-12-13T23:00:00.000Z',
    );
    expect(pauseUntil('tomorrow', now, 'UTC')?.toISOString()).toBe('2026-12-14T00:00:00.000Z');
  });
});
