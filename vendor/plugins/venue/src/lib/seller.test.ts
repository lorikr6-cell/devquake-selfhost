import { describe, expect, it } from 'vitest';
import { NO_LEGAL } from './receipt';
import { asPaid, parseSeller, sellerJson, type Seller } from './seller';

const before: Seller = {
  name: 'Cafe Aroma',
  country: 'HU',
  currency: 'HUF',
  decimals: 0,
  tips: { tipMode: 'fixed', tipPercents: [1500], tipFixedMinor: 500 },
  legal: { ...NO_LEGAL, legalName: 'Aroma Kft', address: 'Fo utca 1', taxId: '123', prefix: 'A' },
  logo: 'data:image/png;base64,AAAA',
};
const now = {
  id: 1,
  name: 'New name',
  country: 'RO',
  currency: 'RON',
  decimals: 2,
  tips: { tipMode: 'off' as const, tipPercents: [], tipFixedMinor: 0 },
  legal: { ...NO_LEGAL, legalName: 'New SRL', address: 'Strada 2', taxId: '999', prefix: 'B' },
};

describe('the seller as paid', () => {
  it('keeps the details, logo and money settings of the payment', () => {
    const kept = parseSeller(sellerJson(before, before.logo));
    const out = asPaid(now, 'data:new', kept);
    expect(out.logo).toBe(before.logo);
    expect(out.venue).toEqual({ id: 1, ...before, logo: undefined });
  });

  it('follows the current details when the kept copy was incomplete, with the number unchanged', () => {
    const incomplete = { ...before, legal: { ...before.legal, taxId: '' } };
    const out = asPaid(now, 'data:new', incomplete);
    expect(out.venue.legal).toEqual({ ...now.legal, prefix: 'A' });
    expect(out.venue.name).toBe('New name');
    expect(out.venue.currency).toBe('HUF');
    expect(out.venue.tips).toEqual(before.tips);
    expect(out.logo).toBe('data:new');
  });

  it('uses the current venue without a readable copy', () => {
    expect(parseSeller('not json')).toBeNull();
    expect(parseSeller('{}')).toBeNull();
    expect(asPaid(now, null, null)).toEqual({ venue: now, logo: null });
  });

  it('gives the same text for the same details, so one copy is shared', () => {
    const shuffled = { ...before, legal: { ...before.legal } };
    expect(sellerJson(shuffled, before.logo)).toBe(sellerJson(before, before.logo));
  });
});
