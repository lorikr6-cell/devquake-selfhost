import { describe, expect, it } from 'vitest';
import { checkCardInput, mayEnable, modeOf } from './card-payments';

const rk = 'rk_test_' + 'a'.repeat(24);
const live = 'rk_live_' + 'b'.repeat(24);
const wh = 'whsec_' + 'c'.repeat(32);

describe('checkCardInput', () => {
  it('takes new keys, trimmed', () => {
    expect(checkCardInput({ apiKey: ` ${rk} `, webhookSecret: wh, enabled: true })).toEqual({
      apiKey: rk,
      webhookSecret: wh,
      enabled: true,
      remove: false,
    });
  });
  it('keeps a saved key when it is left empty', () => {
    expect(checkCardInput({ enabled: false })).toEqual({
      apiKey: '',
      webhookSecret: '',
      enabled: false,
      remove: false,
    });
  });
  it('refuses keys of the wrong kind', () => {
    expect(checkCardInput({ apiKey: 'pk_test_' + 'a'.repeat(24) })).toBeNull();
    expect(checkCardInput({ apiKey: 'rk_test_short' })).toBeNull();
    expect(checkCardInput({ apiKey: 'sk_test_has space ' + 'a'.repeat(24) })).toBeNull();
    expect(checkCardInput({ webhookSecret: 'abc' })).toBeNull();
    expect(checkCardInput({ enabled: 'yes' })).toBeNull();
  });
  it('reads remove', () => {
    expect(checkCardInput({ remove: true })?.remove).toBe(true);
  });
});

describe('modeOf and mayEnable', () => {
  it('tells test from live', () => {
    expect(modeOf(rk)).toBe('test');
    expect(modeOf(live)).toBe('live');
    expect(modeOf('nonsense')).toBeNull();
  });
  it('needs both keys to switch on', () => {
    expect(mayEnable({ apiKey: true, webhookSecret: true })).toBe(true);
    expect(mayEnable({ apiKey: true, webhookSecret: false })).toBe(false);
  });
});
