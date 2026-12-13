// Card payments through the venue's own Stripe account (ADR 0119, stages 2 and 3): the amount Stripe is asked
// for, the Checkout Session's form fields, and what is read back from Stripe's answers. Pure and tested; the
// calls themselves are in stripe-data.ts.

/** Currencies Stripe counts in whole units (no cents). ISK and UGX are not here: Stripe still takes them with two decimals. */
const ZERO_DECIMAL = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'JPY',
  'KMF',
  'KRW',
  'MGA',
  'PYG',
  'RWF',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
]);
/** Currencies with three decimals: not offered (the venue's `decimals` is only 0 or 2). */
const THREE_DECIMAL = new Set(['BHD', 'JOD', 'KWD', 'OMR', 'TND']);

/**
 * The amount in Stripe's smallest unit for a venue amount in minor units, or null when it cannot be paid
 * by card. A venue with 0 decimals (HUF) counts whole forints, but Stripe wants HUF as two-decimal, so x100.
 */
export function stripeAmount(minor: number, currency: string, decimals: number): number | null {
  const cur = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(cur) || !Number.isInteger(minor) || minor <= 0) return null;
  if (THREE_DECIMAL.has(cur)) return null;
  if (decimals !== 0 && decimals !== 2) return null;
  if (ZERO_DECIMAL.has(cur)) return decimals === 0 ? minor : null;
  return decimals === 0 ? minor * 100 : minor;
}

/** The reverse of `stripeAmount`: what Stripe took, in the venue's minor units (for a message to the staff). */
export function fromStripeAmount(amount: number, currency: string, decimals: number): number {
  const cur = currency.trim().toUpperCase();
  return !ZERO_DECIMAL.has(cur) && decimals === 0 ? Math.round(amount / 100) : amount;
}

/** Stripe's smallest charge (about 0.50 of the currency; 175 Ft for HUF), in the venue's minor units. */
export function cardMinimum(currency: string, decimals: number): number {
  const cur = currency.trim().toUpperCase();
  if (cur === 'HUF') return decimals === 0 ? 175 : 17500;
  if (ZERO_DECIMAL.has(cur)) return 50;
  return decimals === 0 ? 1 : 50;
}

/** Below Stripe's smallest charge the guest pays at the table. */
export function mayPayByCard(minor: number, currency: string, decimals: number): boolean {
  return (
    stripeAmount(minor, currency, decimals) !== null && minor >= cardMinimum(currency, decimals)
  );
}

export interface SessionInput {
  billId: number;
  venueId: number;
  venueName: string;
  tableName: string | null;
  amount: number;
  currency: string;
  successUrl: string;
  cancelUrl: string;
  /** Unix seconds; Stripe wants 30 minutes to 24 hours ahead. */
  expiresAt: number;
  /** 'tip': a tip left after the bill was paid (the product is named after the venue only). Default 'bill'. */
  kind?: 'bill' | 'tip' | 'part' | 'takeaway';
}

/**
 * When a new session ends (Unix seconds): 31 minutes after the start of the next minute, so it is over Stripe's
 * 30-minute floor and two taps in the same minute ask for exactly the same thing.
 */
export function sessionExpiry(now: number = Date.now()): number {
  return Math.ceil(now / 60_000) * 60 + 31 * 60;
}

/** The form fields for POST /v1/checkout/sessions (one payment of the whole bill, cards only). */
export function sessionForm(i: SessionInput): URLSearchParams {
  const p = new URLSearchParams();
  p.set('mode', 'payment');
  // The venue is the seller of its own food and drink. New Stripe accounts have Managed Payments on by default
  // (Stripe as the seller, for an extra fee, digital goods only), which also refuses the card-only filter.
  p.set('managed_payments[enabled]', 'false');
  p.set('allowed_payment_method_types[0]', 'card');
  p.set('line_items[0][quantity]', '1');
  p.set('line_items[0][price_data][currency]', i.currency.toLowerCase());
  p.set('line_items[0][price_data][unit_amount]', String(i.amount));
  p.set(
    'line_items[0][price_data][product_data][name]',
    (i.tableName ? `${i.venueName} · ${i.tableName}` : i.venueName).slice(0, 120),
  );
  p.set('success_url', i.successUrl);
  p.set('cancel_url', i.cancelUrl);
  p.set('expires_at', String(i.expiresAt));
  p.set('client_reference_id', `${i.kind === 'takeaway' ? 'takeaway' : 'bill'}-${i.billId}`);
  p.set('metadata[bill]', String(i.billId));
  p.set('metadata[venue]', String(i.venueId));
  if (i.kind && i.kind !== 'bill') {
    p.set('metadata[kind]', i.kind);
    p.set('payment_intent_data[metadata][kind]', i.kind);
  }
  p.set('payment_intent_data[metadata][bill]', String(i.billId));
  p.set('payment_intent_data[metadata][venue]', String(i.venueId));
  return p;
}

export interface CreatedSession {
  id: string;
  url: string;
}

/** The id and hosted page of Stripe's answer; null when it is not a usable session (never trust the shape). */
export function readCreated(body: unknown): CreatedSession | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (typeof b.id !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]{8,200}$/.test(b.id)) return null;
  if (typeof b.url !== 'string' || !/^https:\/\/checkout\.stripe\.com\//.test(b.url)) return null;
  return { id: b.id, url: b.url };
}

export interface PaidEvent {
  eventId: string;
  sessionId: string;
  billId: number;
  venueId: number;
  amountTotal: number;
  currency: string;
  /**
   * 'tip' for a tip left after paying, 'part' for a guest's share of an open bill, 'takeaway' for a takeaway order
   * paid when ordering (`billId` is then the order's id), else the whole bill.
   */
  payKind: 'bill' | 'tip' | 'part' | 'takeaway';
}

/** Why a card was declined, in the few kinds the staff are told. */
export type DeclineReason =
  'funds' | 'limit' | 'expired' | 'cvc' | 'number' | 'auth' | 'processing' | 'declined';

const DECLINES: Record<string, DeclineReason> = {
  insufficient_funds: 'funds',
  card_velocity_exceeded: 'limit',
  withdrawal_count_limit_exceeded: 'limit',
  expired_card: 'expired',
  incorrect_cvc: 'cvc',
  invalid_cvc: 'cvc',
  incorrect_number: 'number',
  invalid_number: 'number',
  authentication_required: 'auth',
  payment_intent_authentication_failure: 'auth',
  processing_error: 'processing',
};

/**
 * Stripe's error of a failed payment as one of those kinds. The bank's own decline code is looked at first.
 * A lost, stolen or suspected card stays a plain "declined": Stripe asks not to tell that to the payer's side.
 */
export function declineReason(error: unknown): DeclineReason {
  const e = (error ?? {}) as { code?: unknown; decline_code?: unknown };
  for (const code of [e.decline_code, e.code])
    if (typeof code === 'string' && Object.hasOwn(DECLINES, code)) return DECLINES[code]!;
  return 'declined';
}

export interface DeclinedEvent {
  billId: number;
  venueId: number;
  reason: DeclineReason;
  /** When Stripe saw it (Unix seconds). */
  at: number;
}

export type ReadEvent =
  | { kind: 'paid'; event: PaidEvent }
  | { kind: 'declined'; event: DeclinedEvent }
  | { kind: 'ignored' }
  | { kind: 'bad' };

/** A declined payment of a bill or of a share of it; anything else (a tip, not ours) is ignored. */
function readDeclined(e: Record<string, unknown>): ReadEvent {
  const obj = (e.data as { object?: Record<string, unknown> } | undefined)?.object;
  const meta = (obj?.metadata ?? {}) as Record<string, unknown>;
  const billId = Number(meta.bill);
  const venueId = Number(meta.venue);
  const at = Number(e.created);
  const ours = [billId, venueId, at].every((n) => Number.isInteger(n) && n > 0);
  // A takeaway order's number is not a bill's: its declined card concerns no table.
  if (!ours || meta.kind === 'tip' || meta.kind === 'takeaway') return { kind: 'ignored' };
  return {
    kind: 'declined',
    event: { billId, venueId, at, reason: declineReason(obj?.last_payment_error) },
  };
}

/** What a verified webhook body means for us: a paid Checkout Session, something to ignore, or garbage. */
export function readEvent(raw: string): ReadEvent {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { kind: 'bad' };
  }
  if (!json || typeof json !== 'object') return { kind: 'bad' };
  const e = json as Record<string, unknown>;
  if (typeof e.id !== 'string' || e.id.length > 80 || typeof e.type !== 'string')
    return { kind: 'bad' };
  if (e.type === 'payment_intent.payment_failed') return readDeclined(e);
  if (e.type !== 'checkout.session.completed') return { kind: 'ignored' };
  const obj = (e.data as { object?: Record<string, unknown> } | undefined)?.object;
  if (!obj || typeof obj.id !== 'string') return { kind: 'bad' };
  if (obj.payment_status !== 'paid') return { kind: 'ignored' };
  const meta = (obj.metadata ?? {}) as Record<string, unknown>;
  const billId = Number(meta.bill);
  const venueId = Number(meta.venue);
  const amountTotal = Number(obj.amount_total);
  if (
    !Number.isInteger(billId) ||
    billId <= 0 ||
    !Number.isInteger(venueId) ||
    venueId <= 0 ||
    !Number.isInteger(amountTotal) ||
    typeof obj.currency !== 'string'
  )
    return { kind: 'bad' };
  return {
    kind: 'paid',
    event: {
      eventId: e.id,
      sessionId: obj.id,
      billId,
      venueId,
      amountTotal,
      currency: obj.currency.toUpperCase(),
      payKind:
        meta.kind === 'tip' || meta.kind === 'part' || meta.kind === 'takeaway'
          ? meta.kind
          : 'bill',
    },
  };
}

/** Whether a paid session covers the bill as it stands now (amount in Stripe's unit and the currency). */
export function coversBill(
  event: Pick<PaidEvent, 'amountTotal' | 'currency'>,
  billMinor: number,
  currency: string,
  decimals: number,
): boolean {
  const expected = stripeAmount(billMinor, currency, decimals);
  return (
    expected !== null &&
    event.amountTotal === expected &&
    event.currency === currency.trim().toUpperCase()
  );
}
