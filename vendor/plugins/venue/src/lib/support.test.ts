import { describe, expect, it } from 'vitest';
import { checkSupport, payLink, periodsOf, supportAmount } from './support';

describe('checkSupport', () => {
  it('takes a share with the agreement, per day or month', () => {
    expect(checkSupport({ bp: 200, period: 'month', agree: true })).toEqual({
      bp: 200,
      period: 'month',
    });
    expect(checkSupport({ bp: 50, period: 'day', agree: true })).toEqual({ bp: 50, period: 'day' });
  });
  it('turns off without the agreement box', () => {
    expect(checkSupport({ bp: 0, period: 'month' })).toEqual({ bp: 0, period: 'month' });
    expect(checkSupport({ bp: 200, period: 'month' })).toBeNull();
    expect(checkSupport({ bp: 200, period: 'month', agree: 'yes' })).toBeNull();
  });
  it('refuses a share that is too big, fractional, negative or has no period', () => {
    expect(checkSupport({ bp: 1001, period: 'day', agree: true })).toBeNull();
    expect(checkSupport({ bp: 10.5, period: 'day', agree: true })).toBeNull();
    expect(checkSupport({ bp: -1, period: 'day', agree: true })).toBeNull();
    expect(checkSupport({ bp: '100', period: 'day', agree: true })).toBeNull();
    expect(checkSupport({ bp: 100, period: 'week', agree: true })).toBeNull();
  });
});

describe('supportAmount', () => {
  it('rounds the share of the net sales', () => {
    expect(supportAmount(1_000_000, 200)).toBe(20_000);
    expect(supportAmount(12_345, 150)).toBe(185);
    expect(supportAmount(0, 200)).toBe(0);
    expect(supportAmount(5000, 0)).toBe(0);
    expect(supportAmount(-100, 200)).toBe(0);
  });
});

describe('periodsOf', () => {
  it('gives today and yesterday for a day', () => {
    expect(periodsOf('day', '2026-03-01')).toEqual({
      current: { from: '2026-03-01', to: '2026-03-01' },
      last: { from: '2026-02-28', to: '2026-02-28' },
    });
  });
  it('gives the month so far and the whole previous month', () => {
    expect(periodsOf('month', '2026-03-15')).toEqual({
      current: { from: '2026-03-01', to: '2026-03-15' },
      last: { from: '2026-02-01', to: '2026-02-28' },
    });
    expect(periodsOf('month', '2027-01-02').last).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
});

describe('payLink', () => {
  it('adds the amount and currency to a paypal.me link', () => {
    expect(payLink('https://paypal.me/devquake', 18_550, 2, 'EUR')).toBe(
      'https://www.paypal.me/devquake/185.50EUR',
    );
    expect(payLink('https://www.paypal.me/devquake/', 4000, 0, 'HUF')).toBe(
      'https://www.paypal.me/devquake/4000HUF',
    );
  });
  it('keeps a paypal.com link as it is, and a paypal.me link when there is no amount', () => {
    expect(payLink('https://www.paypal.com/donate/?hosted_button_id=ABC', 500, 2, 'EUR')).toBe(
      'https://www.paypal.com/donate/?hosted_button_id=ABC',
    );
    expect(payLink('https://paypal.me/devquake', 0, 2, 'EUR')).toBe('https://paypal.me/devquake');
  });
  it('refuses anything else', () => {
    expect(payLink(null, 100, 2, 'EUR')).toBeNull();
    expect(payLink('', 100, 2, 'EUR')).toBeNull();
    expect(payLink('http://paypal.me/devquake', 100, 2, 'EUR')).toBeNull();
    expect(payLink('https://evil.example/paypal.me/x', 100, 2, 'EUR')).toBeNull();
    expect(payLink('https://paypal.me.evil.example/x', 100, 2, 'EUR')).toBeNull();
    expect(payLink('https://user:pw@paypal.me/x', 100, 2, 'EUR')).toBeNull();
    expect(payLink('javascript:alert(1)', 100, 2, 'EUR')).toBeNull();
    expect(payLink('https://paypal.me/', 100, 2, 'EUR')).toBeNull();
  });
});
