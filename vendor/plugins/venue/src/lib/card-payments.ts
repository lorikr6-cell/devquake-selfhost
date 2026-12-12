// The venue's own Stripe account for card payments at the table (ADR 0119, stage 1: keys and switch).
// Pure and tested; the database parts are in card-payments-data.ts.

const API_KEY = /^(?:rk|sk)_(test|live)_[A-Za-z0-9]{16,200}$/;
const WEBHOOK = /^whsec_[A-Za-z0-9]{16,200}$/;

export type StripeMode = 'test' | 'live';

export interface CardInput {
  /** A new restricted API key; empty or missing keeps the saved one. */
  apiKey?: string;
  /** A new webhook signing secret; empty or missing keeps the saved one. */
  webhookSecret?: string;
  enabled: boolean;
  /** Delete both keys and switch off. */
  remove: boolean;
}

/**
 * The owner's form, checked; null when not valid. Keys are only checked for their kind and mode here
 * (Stripe's own answer comes when a payment is made); a live key needs a live-looking webhook later too.
 */
export function checkCardInput(raw: Record<string, unknown>): CardInput | null {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const apiKey = str(raw.apiKey);
  const webhookSecret = str(raw.webhookSecret);
  if (apiKey && !API_KEY.test(apiKey)) return null;
  if (webhookSecret && !WEBHOOK.test(webhookSecret)) return null;
  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') return null;
  return { apiKey, webhookSecret, enabled: raw.enabled === true, remove: raw.remove === true };
}

/** `test` or `live`, from the key. */
export function modeOf(apiKey: string): StripeMode | null {
  return API_KEY.exec(apiKey)?.[1] === 'live' ? 'live' : API_KEY.test(apiKey) ? 'test' : null;
}

/** The switch may only be on when both keys are saved. */
export function mayEnable(has: { apiKey: boolean; webhookSecret: boolean }): boolean {
  return has.apiKey && has.webhookSecret;
}
