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

/**
 * Gives the payment of a Checkout Session back, all that is left of it or `part` (in Stripe's units). The venue's
 * key needs write access to Charges and Refunds.
 * True when Stripe accepted the refund or had already refunded it; false otherwise, with the reason logged.
 */
export async function refundSession(
  apiKey: string,
  sessionId: string,
  fetcher: typeof fetch = fetch,
  part?: { units: number; tag: string },
): Promise<boolean> {
  const headers = { Authorization: `Bearer ${apiKey}`, 'Stripe-Version': STRIPE_API_VERSION };
  try {
    const found = await fetcher(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers, signal: AbortSignal.timeout(10_000) },
    );
    const session = found.ok ? ((await found.json()) as { payment_intent?: unknown }) : null;
    if (typeof session?.payment_intent !== 'string') {
      console.error(`venue: Stripe did not give the payment to refund (${found.status})`);
      return false;
    }
    const res = await fetcher('https://api.stripe.com/v1/refunds', {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/x-www-form-urlencoded',
        // Two taps in the same minute are one request; Stripe never refunds more than was paid.
        'Idempotency-Key': `venue-refund-${sessionId}-${part ? `${part.tag}-` : ''}${Math.floor(Date.now() / 60_000)}`,
      },
      body: new URLSearchParams({
        payment_intent: session.payment_intent,
        ...(part ? { amount: String(part.units) } : {}),
      }).toString(),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as {
      status?: string;
      error?: { code?: string; message?: string };
    } | null;
    if (res.ok) return body?.status === 'succeeded' || body?.status === 'pending';
    if (body?.error?.code === 'charge_already_refunded') return true;
    console.error(`venue: Stripe refused a refund (${res.status}): ${body?.error?.message ?? ''}`);
    return false;
  } catch (error) {
    console.error('venue: Stripe could not be reached', error instanceof Error ? error.name : '');
    return false;
  }
}
