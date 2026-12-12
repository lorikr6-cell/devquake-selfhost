import { describe, expect, it } from 'vitest';
import {
  NO_LEGAL,
  checkLegal,
  missingLegal,
  receiptLines,
  regLabelKey,
  prebillOf,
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

describe('prebillOf', () => {
  it('is its own series, marked with a P after the prefix', () => {
    expect(prebillOf('', 7)).toBe('P000007');
    expect(prebillOf('A-', 42)).toBe('A-P000042');
    expect(prebillOf('A-', 42)).not.toBe(serialOf('A-', 42));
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

import { LOGO_MAX_CHARS, checkLogo, serialNumberOf } from './receipt';

describe('checkLogo', () => {
  const png =
    'data:image/png;base64,' +
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8]).toString('base64');
  it('accepts a picture whose bytes match its type', () => {
    expect(checkLogo(png)).toBe(png);
    const jpg =
      'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]).toString('base64');
    expect(checkLogo(jpg)).toBe(jpg);
    const webp =
      'data:image/webp;base64,' +
      Buffer.from('RIFF\u0001\u0002\u0003\u0004WEBPVP8 ', 'latin1').toString('base64');
    expect(checkLogo(webp)).toBe(webp);
  });
  it('refuses a mismatch, other types, svg, odd characters and big ones', () => {
    expect(checkLogo(png.replace('image/png', 'image/jpeg'))).toBeNull();
    expect(checkLogo('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull();
    expect(checkLogo('data:image/png;base64,<script>')).toBeNull();
    expect(checkLogo('https://example.com/a.png')).toBeNull();
    expect(checkLogo(5)).toBeNull();
    expect(checkLogo('data:image/png;base64,' + 'A'.repeat(LOGO_MAX_CHARS))).toBeNull();
  });
});

describe('serialNumberOf', () => {
  it('reads the whole serial or just its digits', () => {
    expect(serialNumberOf('A', 'A000123')).toBe(123);
    expect(serialNumberOf('A', ' a-000123 ')).toBe(123);
    expect(serialNumberOf('A', '123')).toBe(123);
    expect(serialNumberOf('', '45')).toBe(45);
  });
  it('is null for anything that is not a number', () => {
    expect(serialNumberOf('A', 'latte')).toBeNull();
    expect(serialNumberOf('A', 'B000123')).toBeNull();
    expect(serialNumberOf('A', '0')).toBeNull();
    expect(serialNumberOf('A', '')).toBeNull();
    expect(serialNumberOf('A', '1234567890')).toBeNull();
  });
});
