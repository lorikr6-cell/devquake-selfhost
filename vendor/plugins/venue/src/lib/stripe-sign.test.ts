import { describe, expect, it } from 'vitest';
import { signForTest, verifyStripeSignature } from './stripe-sign';

const SECRET = 'whsec_testsecret1234567890';
const BODY = '{"id":"evt_1","type":"checkout.session.completed"}';
const NOW = 1_800_000_000;

describe('verifyStripeSignature', () => {
  it('accepts a header made with the secret', () => {
    expect(verifyStripeSignature(BODY, signForTest(BODY, SECRET, NOW), SECRET, NOW)).toBe(true);
  });
  it('matches a fixed vector (HMAC-SHA256 of "t.body")', () => {
    // Made independently: printf '%s' '1800000000.<body>' | openssl dgst -sha256 -hmac whsec_testsecret1234567890
    const header = `t=${NOW},v1=0444b1b9c2c3108d04d8babe7f5444b249086c7a446ef25eb4a6edd96bfca96c`;
    expect(verifyStripeSignature(BODY, header, SECRET, NOW + 10)).toBe(true);
    expect(signForTest(BODY, SECRET, NOW)).toBe(header);
  });
  it('refuses a changed body, another secret, a missing or malformed header', () => {
    const h = signForTest(BODY, SECRET, NOW);
    expect(verifyStripeSignature(BODY + ' ', h, SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(BODY, h, 'whsec_other', NOW)).toBe(false);
    expect(verifyStripeSignature(BODY, null, SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(BODY, 'garbage', SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(BODY, `t=${NOW},v1=zz`, SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(BODY, h, '', NOW)).toBe(false);
  });
  it('refuses an old or future timestamp (replay) but accepts within five minutes', () => {
    const h = signForTest(BODY, SECRET, NOW);
    expect(verifyStripeSignature(BODY, h, SECRET, NOW + 299)).toBe(true);
    expect(verifyStripeSignature(BODY, h, SECRET, NOW + 301)).toBe(false);
    expect(verifyStripeSignature(BODY, h, SECRET, NOW - 301)).toBe(false);
  });
  it('accepts when any of several v1 signatures matches', () => {
    const good = signForTest(BODY, SECRET, NOW);
    const header = `t=${NOW},v1=${'0'.repeat(64)},${good.split(',')[1]}`;
    expect(verifyStripeSignature(BODY, header, SECRET, NOW)).toBe(true);
  });
});
