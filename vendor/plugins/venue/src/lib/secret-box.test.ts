import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hintOf, openSecret, sealSecret, secretKeyFrom } from './secret-box';

const key = randomBytes(32);

describe('secret box', () => {
  it('seals and opens a secret', () => {
    const sealed = sealSecret('rk_live_abcdefghijklmnop1234', key);
    expect(sealed).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(sealed).not.toContain('abcdefgh');
    expect(openSecret(sealed, key)).toBe('rk_live_abcdefghijklmnop1234');
  });
  it('never seals the same text the same way twice', () => {
    expect(sealSecret('x', key)).not.toBe(sealSecret('x', key));
  });
  it('does not open under another key, or when damaged', () => {
    const sealed = sealSecret('whsec_abcdefghijklmnop', key);
    expect(openSecret(sealed, randomBytes(32))).toBeNull();
    expect(openSecret(sealed.slice(0, -2) + 'AA', key)).toBeNull();
    expect(openSecret('v2.a.b.c', key)).toBeNull();
    expect(openSecret('', key)).toBeNull();
  });
  it('takes only a 32-byte base64 key from the environment', () => {
    expect(secretKeyFrom({ VENUE_SECRET_KEY: key.toString('base64') })?.equals(key)).toBe(true);
    expect(secretKeyFrom({ VENUE_SECRET_KEY: randomBytes(16).toString('base64') })).toBeNull();
    expect(secretKeyFrom({ VENUE_SECRET_KEY: '' })).toBeNull();
    expect(secretKeyFrom({})).toBeNull();
  });
  it('shows only the kind and the last four characters', () => {
    expect(hintOf('rk_live_abcdefghijklmnop1234')).toBe('rk_live_…1234');
    expect(hintOf('whsec_abcdefghijklmnop5678')).toBe('whsec_…5678');
    expect(hintOf('weird')).toBe('…eird');
  });
});
