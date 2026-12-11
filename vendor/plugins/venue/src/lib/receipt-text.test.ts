import { describe, expect, it } from 'vitest';
import { NO_LEGAL } from './receipt';
import { WIDTH, receiptText, twoColumns, wrap, type ReceiptDoc } from './receipt-text';

const label = (k: string, v?: Record<string, string | number>) =>
  v ? `${k}(${Object.values(v).join(',')})` : k;
const money = (m: number) => `${(m / 100).toFixed(2)} EUR`;
const plain = (m: number) => (m / 100).toFixed(2);

const doc: ReceiptDoc = {
  venueName: 'Café',
  country: 'HU',
  legal: {
    ...NO_LEGAL,
    legalName: 'Kávé Kft.',
    address: 'Budapest, Fő utca 1.',
    taxId: '12345678-1-42',
  },
  paid: true,
  serial: 'A-000042',
  date: '11 Dec 2026, 17:11',
  table: 'Window bar',
  waiter: 'Anna',
  reservation: { time: '19:30', party: 4 },
  lines: [{ name: 'Espresso', qty: 1, unitGross: 290, gross: 290, net: 264, vatRate: 1000 }],
  subtotal: 290,
  discount: 0,
  net: 264,
  vat: [{ rate: 1000, net: 264, vat: 26 }],
  gross: 290,
  tip: 0,
  total: 290,
  gift: { amount: 100, tail: 'AB12' },
  payments: [{ method: 'cash', amount: 190 }],
};

describe('twoColumns and wrap', () => {
  it('pads to the width and cuts the left side, never the amount', () => {
    expect(twoColumns('Soup', '2.00 EUR')).toHaveLength(WIDTH);
    const long = twoColumns('A very long name of a dish on a menu', '12.50 EUR');
    expect(long).toHaveLength(WIDTH);
    expect(long.endsWith('12.50 EUR')).toBe(true);
  });
  it('breaks lines at spaces', () => {
    expect(wrap('aaa bbb ccc', 7)).toEqual(['aaa bbb', 'ccc']);
    expect(wrap('x'.repeat(40), 10)).toEqual(['x'.repeat(10)]);
  });
});

describe('receiptText', () => {
  it('has every part of the paid note and stays within the width', () => {
    const text = receiptText(doc, label, money, plain);
    for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(WIDTH);
    expect(text).toContain('A-000042');
    expect(text).toContain('Kávé Kft.');
    expect(text).toContain('taxHU: 12345678-1-42');
    expect(text).toContain('reservation(19:30,4)');
    expect(text).toContain('Espresso');
    expect(text).toContain('1 x 2.90');
    expect(text).toMatch(/grand\s+2\.90 EUR/);
    expect(text).toContain('giftCard …AB12');
    expect(text).toMatch(/cash\s+1\.90 EUR/);
    expect(text).toContain('notFiscal');
  });
  it('shows the unpaid bill without a serial or payments', () => {
    const text = receiptText({ ...doc, paid: false, serial: null }, label, money, plain);
    expect(text).toContain('TITLEOPEN');
    expect(text).not.toContain('serial');
    expect(text).not.toContain('giftCard');
    expect(text).not.toMatch(/cash\s/);
  });
  it('shows the number of the unpaid bill, and on the paid note as a reference', () => {
    const open = receiptText(
      { ...doc, paid: false, serial: null, prebill: 'A-P000007' },
      label,
      money,
      plain,
    );
    expect(open).toContain('prebill: A-P000007');
    expect(open).not.toContain('serial');
    const paid = receiptText({ ...doc, prebill: 'A-P000007' }, label, money, plain);
    expect(paid).toContain('serial: A-000042');
    expect(paid).toContain('prebill: A-P000007');
    expect(receiptText({ ...doc, prebill: null }, label, money, plain)).not.toContain('prebill');
  });
});
