import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionExpiry, sessionForm } from './stripe';
import { createSession, STRIPE_API_VERSION } from './stripe-api';

const formAt = (now: number) =>
  sessionForm({
    billId: 1,
    venueId: 2,
    venueName: 'Cafe',
    tableName: 'T1',
    amount: 1500,
    currency: 'EUR',
    successUrl: 'https://x/b/a?paid=1',
    cancelUrl: 'https://x/b/a',
    expiresAt: sessionExpiry(now),
  });

const answer = {
  id: 'cs_test_abcdefgh1234',
  url: 'https://checkout.stripe.com/c/pay/x',
};

describe('createSession', () => {
  afterEach(() => vi.restoreAllMocks());

  it('pins the API version and returns the page', async () => {
    const fetcher = vi.fn(async () => Response.json(answer));
    expect(await createSession('rk_test_x', 'venue-2-bill-1', formAt(0), fetcher)).toEqual(answer);
    const init = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>)['Stripe-Version']).toBe(STRIPE_API_VERSION);
  });

  it('sends the same request within a minute and a new one later', async () => {
    const keys: string[] = [];
    const fetcher = vi.fn(async (_url: unknown, init?: RequestInit) => {
      keys.push((init!.headers as Record<string, string>)['Idempotency-Key']!);
      return Response.json(answer);
    });
    for (const now of [61_000, 119_000, 121_000])
      await createSession('k', 'venue-2-bill-1', formAt(now), fetcher as typeof fetch);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('answers null and logs why when Stripe refuses', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetcher = vi.fn(async () =>
      Response.json({ error: { type: 'invalid_request_error', message: 'no' } }, { status: 400 }),
    );
    expect(await createSession('k', 'i', formAt(0), fetcher)).toBeNull();
    expect(log.mock.calls[0]![0]).toContain('invalid_request_error');
  });

  it('keeps the expiry at least 30 minutes ahead', () => {
    for (const now of [0, 59_999, 60_000, 1_234_567])
      expect(sessionExpiry(now) - now / 1000).toBeGreaterThanOrEqual(31 * 60);
  });
});
