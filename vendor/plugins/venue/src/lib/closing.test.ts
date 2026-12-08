import { describe, expect, it } from 'vitest';
import { cashDifference, checkClosing, expectedCash } from './closing';

describe('the closing', () => {
  it('expects the float plus the cash payments, and reports the difference', () => {
    expect(expectedCash(20000, 150000)).toBe(170000);
    expect(cashDifference(169500, 170000)).toBe(-500);
    expect(cashDifference(170200, 170000)).toBe(200);
  });

  it('accepts whole amounts, defaults the float to 0 and trims the note', () => {
    expect(checkClosing({ countedMinor: 5000, note: '  all   fine ' })).toEqual({
      floatMinor: 0,
      countedMinor: 5000,
      note: 'all fine',
    });
  });

  it('refuses missing, negative, fractional and non-numeric amounts', () => {
    expect(checkClosing({})).toBeNull();
    expect(checkClosing({ countedMinor: -1 })).toBeNull();
    expect(checkClosing({ countedMinor: 10.5 })).toBeNull();
    expect(checkClosing({ countedMinor: '10' })).toBeNull();
    expect(checkClosing({ countedMinor: 10, floatMinor: -5 })).toBeNull();
  });
});
