// The one call that makes a Stripe Checkout Session, with the venue's own key (the whole bill, a guest's share
// and a tip). The API version is pinned: without it Stripe uses the account's own default, so a new account and
// an old one would accept different fields (2026-09-30 removed `payment_method_types`).

import { readCreated, type CreatedSession } from './stripe';

export const STRIPE_API_VERSION = '2026-09-30.endive';

/**
 * Creates the session; null when Stripe refused or could not be reached (the reason is logged, never shown to
 * guests). The idempotency key ends with the session's expiry: two taps in the same minute send the same request
 * and get the same session, while a later retry is a new request and not Stripe's stored earlier answer.
 */
export async function createSession(
  apiKey: string,
  idempotencyKey: string,
  form: URLSearchParams,
  fetcher: typeof fetch = fetch,
): Promise<CreatedSession | null> {
  try {
    const res = await fetcher('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': STRIPE_API_VERSION,
        'Idempotency-Key': `${idempotencyKey}-${form.get('expires_at')}`,
      },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { type?: string; message?: string };
      } | null;
      console.error(
        `venue: Stripe refused a payment page (${res.status} ${body?.error?.type ?? ''}): ${body?.error?.message ?? ''}`,
      );
      return null;
    }
    return readCreated(await res.json());
  } catch (error) {
    console.error('venue: Stripe could not be reached', error instanceof Error ? error.name : '');
    return null;
  }
}
