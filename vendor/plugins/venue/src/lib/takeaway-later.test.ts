import { describe, expect, it } from 'vitest';
import { laterSlots } from './takeaway-later';

const day = { opens: '10:00', closes: '12:00' };

describe('laterSlots', () => {
  it('starts after opening plus the preparation time and ends at closing', () => {
    expect(laterSlots(day, 8 * 60, 20)).toEqual([
      '10:30',
      '10:45',
      '11:00',
      '11:15',
      '11:30',
      '11:45',
      '12:00',
    ]);
  });

  it('starts after now plus the preparation time', () => {
    expect(laterSlots(day, 11 * 60 + 7, 20)).toEqual(['11:30', '11:45', '12:00']);
    expect(laterSlots(day, 11 * 60 + 50, 20)).toEqual([]);
  });

  it('offers nothing on a closed day and stops before midnight for a late closing', () => {
    expect(laterSlots(null, 0, 20)).toEqual([]);
    expect(laterSlots({ opens: '18:00', closes: '02:00' }, 23 * 60, 15).at(-1)).toBe('23:45');
  });
});
