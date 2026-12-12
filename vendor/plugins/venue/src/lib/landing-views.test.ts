import { describe, expect, it } from 'vitest';
import { sumViews } from './landing-views';

describe('visit numbers', () => {
  it('adds the days up', () => {
    expect(sumViews([])).toEqual({ views: 0, scans: 0 });
    expect(
      sumViews([
        { day: '2026-12-12', views: 5, scans: 2 },
        { day: '2026-12-11', views: 3, scans: 0 },
      ]),
    ).toEqual({ views: 8, scans: 2 });
  });
});
