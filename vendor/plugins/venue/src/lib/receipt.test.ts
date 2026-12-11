import { describe, expect, it } from 'vitest';
import {
  NO_LEGAL,
  checkLegal,
  missingLegal,
  receiptLines,
  regLabelKey,
  serialOf,
  taxLabelKey,
} from './receipt';

describe('serialOf', () => {
  it('pads the counter and keeps the prefix', () => {
    expect(serialOf('', 7)).toBe('000007');
    expect(serialOf('A-', 42)).toBe('A-000042');
    expect(serialOf('', 1234567)).toBe('1234567');
  });
});

describe('missingLegal', () => {
  it('lists what the EU minimum needs and is not filled in', () => {
    expect(missingLegal(NO_LEGAL)).toEqual(['legalName', 'address', 'taxId']);
    expect(
      missingLegal({ ...NO_LEGAL, legalName: 'Kávé Kft.', address: 'Budapest', taxId: ' ' }),
    ).toEqual(['taxId']);
    expect(missingLegal({ ...NO_LEGAL, legalName: 'A', address: 'B', taxId: 'C' })).toEqual([]);
  });
});

describe('labels', () => {
  it('follow the country', () => {
    expect(taxLabelKey('HU')).toBe('taxHU');
    expect(taxLabelKey('RO')).toBe('taxRO');
    expect(taxLabelKey('DE')).toBe('taxId');
    expect(regLabelKey('RO')).toBe('regRO');
    expect(regLabelKey('AT')).toBe('regNo');
  });
});

describe('checkLegal', () => {
  it('trims, makes single lines and cuts to length', () => {
    const r = checkLegal({ legalName: '  Kávé\nKft. ', address: 'x'.repeat(300), prefix: 'A-' });
    expect(r?.legalName).toBe('Kávé Kft.');
    expect(r?.address).toHaveLength(240);
    expect(r?.prefix).toBe('A-');
    expect(r?.taxId).toBe('');
  });
  it('refuses a prefix with odd characters', () => {
    expect(checkLegal({ prefix: '<b>' })).toBeNull();
    expect(checkLegal({ prefix: 'ABCDEFGHIJ' })?.prefix).toBe('ABCDEFGH');
  });
  it('ignores non-text values', () => {
    expect(checkLegal({ legalName: 5, taxId: null })?.legalName).toBe('');
  });
});

describe('receiptLines', () => {
  it('gives each line with and without VAT', () => {
    const [a, b] = receiptLines([
      { name: 'Soup', qty: 2, priceMinor: 1270, vatRate: 2700 },
      { name: 'Water', qty: 1, priceMinor: 500, vatRate: 500 },
    ]);
    expect(a).toMatchObject({ unitGross: 1270, gross: 2540, net: 2000, vatRate: 2700 });
    expect(b).toMatchObject({ gross: 500, net: 476 });
  });
  it('skips lines with no quantity', () => {
    expect(receiptLines([{ name: 'x', qty: 0, priceMinor: 1, vatRate: 0 }])).toEqual([]);
  });
});
