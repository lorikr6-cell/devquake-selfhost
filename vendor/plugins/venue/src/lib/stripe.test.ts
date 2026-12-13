import { describe, expect, it } from 'vitest';
import {
  coversBill,
  fromStripeAmount,
  mayPayByCard,
  readCreated,
  readEvent,
  sessionForm,
  stripeAmount,
  declineReason,
} from './stripe';

describe('a declined card', () => {
  const failed = (error: object, meta: object = { bill: '7', venue: '2' }) =>
    JSON.stringify({
      id: 'evt_1',
      type: 'payment_intent.payment_failed',
      created: 1_800_000_000,
      data: { object: { id: 'pi_1', metadata: meta, last_payment_error: error } },
    });

  it('is read with its bill and the kind of reason', () => {
    expect(
      readEvent(failed({ code: 'card_declined', decline_code: 'insufficient_funds' })),
    ).toEqual({
      kind: 'declined',
      event: { billId: 7, venueId: 2, at: 1_800_000_000, reason: 'funds' },
    });
  });

  it('never says that a card is lost, stolen or suspected', () => {
    for (const code of ['lost_card', 'stolen_card', 'fraudulent', 'generic_decline', 'toString'])
      expect(declineReason({ code: 'card_declined', decline_code: code })).toBe('declined');
  });

  it('is ignored for a tip or a payment that is not ours', () => {
    expect(readEvent(failed({}, { bill: '7', venue: '2', kind: 'tip' })).kind).toBe('ignored');
    expect(readEvent(failed({}, {})).kind).toBe('ignored');
  });
});

describe('stripeAmount', () => {
  it('multiplies whole forints by 100 for HUF', () => {
    expect(stripeAmount(4500, 'HUF', 0)).toBe(450000);
  });
  it('keeps two-decimal amounts as they are', () => {
    expect(stripeAmount(1250, 'EUR', 2)).toBe(1250);
    expect(stripeAmount(1250, 'ron', 2)).toBe(1250);
  });
  it('keeps whole units for zero-decimal currencies, refuses cents on them', () => {
    expect(stripeAmount(900, 'JPY', 0)).toBe(900);
    expect(stripeAmount(900, 'JPY', 2)).toBeNull();
  });
  it('refuses bad input and three-decimal currencies', () => {
    expect(stripeAmount(0, 'EUR', 2)).toBeNull();
    expect(stripeAmount(-5, 'EUR', 2)).toBeNull();
    expect(stripeAmount(10.5, 'EUR', 2)).toBeNull();
    expect(stripeAmount(1000, 'EU', 2)).toBeNull();
    expect(stripeAmount(1000, 'KWD', 2)).toBeNull();
    expect(stripeAmount(1000, 'EUR', 3)).toBeNull();
  });
});

describe('fromStripeAmount', () => {
  it('turns Stripe amounts back into the venues minor units', () => {
    expect(fromStripeAmount(450000, 'HUF', 0)).toBe(4500);
    expect(fromStripeAmount(1250, 'EUR', 2)).toBe(1250);
    expect(fromStripeAmount(900, 'JPY', 0)).toBe(900);
  });
});

describe('mayPayByCard', () => {
  it("needs Stripe's minimum", () => {
    expect(mayPayByCard(49, 'EUR', 2)).toBe(false);
    expect(mayPayByCard(50, 'EUR', 2)).toBe(true);
    expect(mayPayByCard(174, 'HUF', 0)).toBe(false);
    expect(mayPayByCard(175, 'HUF', 0)).toBe(true);
  });
});

describe('sessionForm', () => {
  const form = sessionForm({
    billId: 7,
    venueId: 2,
    venueName: 'Café Test',
    tableName: 'T5',
    amount: 450000,
    currency: 'HUF',
    successUrl: 'https://venue.devquake.com/b/ABC?paid=1',
    cancelUrl: 'https://venue.devquake.com/b/ABC',
    expiresAt: 1_800_001_800,
  });
  it('is one card payment for the whole bill with the bill in the metadata', () => {
    expect(form.get('mode')).toBe('payment');
    expect(form.get('allowed_payment_method_types[0]')).toBe('card');
    expect(form.get('managed_payments[enabled]')).toBe('false');
    expect(form.get('line_items[0][price_data][unit_amount]')).toBe('450000');
    expect(form.get('line_items[0][price_data][currency]')).toBe('huf');
    expect(form.get('line_items[0][price_data][product_data][name]')).toBe('Café Test · T5');
    expect(form.get('metadata[bill]')).toBe('7');
    expect(form.get('metadata[venue]')).toBe('2');
    expect(form.get('expires_at')).toBe('1800001800');
  });
});

describe('readCreated', () => {
  it("takes a session with Stripe's own page only", () => {
    expect(
      readCreated({
        id: 'cs_test_a1B2c3D4e5',
        url: 'https://checkout.stripe.com/c/pay/cs_test_a1',
      }),
    ).toEqual({ id: 'cs_test_a1B2c3D4e5', url: 'https://checkout.stripe.com/c/pay/cs_test_a1' });
    expect(readCreated({ id: 'cs_test_a1B2c3D4e5', url: 'https://evil.example/x' })).toBeNull();
    expect(readCreated({ id: 'pi_123', url: 'https://checkout.stripe.com/x' })).toBeNull();
    expect(readCreated(null)).toBeNull();
    expect(readCreated('x')).toBeNull();
  });
});

const evt = (over: Record<string, unknown> = {}, type = 'checkout.session.completed') =>
  JSON.stringify({
    id: 'evt_1',
    type,
    data: {
      object: {
        id: 'cs_test_a1B2c3D4e5',
        payment_status: 'paid',
        amount_total: 450000,
        currency: 'huf',
        metadata: { bill: '7', venue: '2' },
        ...over,
      },
    },
  });

describe('readEvent', () => {
  it('reads a paid session', () => {
    expect(readEvent(evt())).toEqual({
      kind: 'paid',
      event: {
        eventId: 'evt_1',
        sessionId: 'cs_test_a1B2c3D4e5',
        billId: 7,
        venueId: 2,
        amountTotal: 450000,
        currency: 'HUF',
        payKind: 'bill',
      },
    });
  });
  it('knows a tip session', () => {
    const r = readEvent(evt({ metadata: { bill: '7', venue: '2', kind: 'tip' } }));
    expect(r.kind === 'paid' && r.event.payKind).toBe('tip');
  });
  it("tells a guest's share of an open bill from the whole bill", () => {
    const r = readEvent(evt({ metadata: { bill: '7', venue: '2', kind: 'part' } }));
    expect(r.kind === 'paid' && r.event.payKind).toBe('part');
    const whole = readEvent(evt({ metadata: { bill: '7', venue: '2' } }));
    expect(whole.kind === 'paid' && whole.event.payKind).toBe('bill');
  });
  it('ignores other events and unpaid sessions', () => {
    expect(readEvent(evt({}, 'charge.refunded')).kind).toBe('ignored');
    expect(readEvent(evt({ payment_status: 'unpaid' })).kind).toBe('ignored');
  });
  it('rejects garbage', () => {
    expect(readEvent('nope').kind).toBe('bad');
    expect(readEvent('[]').kind).toBe('bad');
    expect(readEvent(evt({ metadata: {} })).kind).toBe('bad');
    expect(readEvent(evt({ amount_total: 'x' })).kind).toBe('bad');
  });
});

describe('coversBill', () => {
  it('needs the same amount and currency as the bill now', () => {
    const e = { amountTotal: 450000, currency: 'HUF' };
    expect(coversBill(e, 4500, 'HUF', 0)).toBe(true);
    expect(coversBill(e, 4600, 'HUF', 0)).toBe(false);
    expect(coversBill(e, 4500, 'EUR', 2)).toBe(false);
  });
});
