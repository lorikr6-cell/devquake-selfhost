import { describe, expect, it } from 'vitest';
import { venueZone } from './venue-zone';

describe('venueZone', () => {
  it('prefers the venue own zone, then its country, then the viewer, then UTC', () => {
    expect(venueZone({ timeZone: 'Europe/Vienna', country: 'RO' }, 'UTC')).toBe('Europe/Vienna');
    expect(venueZone({ timeZone: null, country: 'RO' }, 'UTC')).toBe('Europe/Bucharest');
    expect(venueZone({ timeZone: null, country: 'hu' }, undefined)).toBe('Europe/Budapest');
    expect(venueZone({ timeZone: null, country: 'DE' }, 'Europe/Berlin')).toBe('Europe/Berlin');
    expect(venueZone({ timeZone: null, country: 'DE' }, undefined)).toBe('UTC');
  });

  it('ignores a zone that is not a time zone', () => {
    expect(venueZone({ timeZone: 'Mars/Base', country: 'RO' }, 'UTC')).toBe('Europe/Bucharest');
    expect(venueZone({ timeZone: null, country: 'XX' }, 'Not/AZone')).toBe('UTC');
  });
});
