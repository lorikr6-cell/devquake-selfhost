import { describe, expect, it, vi } from 'vitest';
import { cardMinimum, mayPayByCard, readEvent, sessionForm } from './stripe';
import { applyTakeawayEvent, startTakeawayPay } from './takeaway-pay-data';
import { markPaid, type TakeawayOrder } from './takeaway-data';
import { cleanPayNote, minimumOrder, NEXT, paidBy } from './takeaway';

const venue = { id: 2, name: 'Café', currency: 'HUF', decimals: 0 } as never;
const event = {
  eventId: 'evt_1',
  sessionId: 'cs_test_abcdefgh1234',
  billId: 9,
  venueId: 2,
  amountTotal: 500_000,
  currency: 'HUF',
  payKind: 'takeaway' as const,
};
const order = {
  id: 9,
  code: 'abcdefghjkmn',
  status: 'unpaid',
  total_minor: 5000,
  bill_id: null,
  kind: 'pickup',
  guest_name: 'Ann',
};

/** A database that answers each query by what it asks for and records the writes. */
function fake(o: Partial<typeof order> | null, session = 'pending', paid = false) {
  const writes: string[] = [];
  const db = {
    query: vi.fn(async (sql: string) => {
      if (sql.includes('SELECT order_id, status')) return [{ order_id: 9, status: session }];
      if (sql.includes('SELECT 1 AS x FROM takeaway_pays')) return paid ? [{ x: 1 }] : [];
      if (sql.includes('FROM takeaway_orders')) return o ? [{ ...order, ...o }] : [];
      return [];
    }),
    execute: vi.fn(async (sql: string) => {
      writes.push(sql);
      return { affectedRows: 1, insertId: 0 };
    }),
  };
  return { db: db as never, writes };
}

const wrote = (writes: string[], text: string) => writes.some((w) => w.includes(text));

describe('a paid takeaway order', () => {
  it('that waited for the money goes to the staff', async () => {
    const { db, writes } = fake({});
    expect(await applyTakeawayEvent(db, venue, event)).toBe('takeaway');
    expect(wrote(writes, "status = 'paid'")).toBe(true);
    expect(wrote(writes, "status = 'waiting'")).toBe(true);
  });

  it.each([
    ['refused meanwhile', { status: 'refused' }, false],
    ['on a bill already', { status: 'done', bill_id: 4 }, false],
    ['with another total', { total_minor: 6000 }, false],
    ['paid a second time', {}, true],
  ])('%s is money to give back', async (_name, change, paid) => {
    const { db, writes } = fake(change as Partial<typeof order>, 'pending', paid);
    expect(await applyTakeawayEvent(db, venue, event)).toBe('flagged');
    expect(wrote(writes, "status = 'refund'")).toBe(true);
    expect(wrote(writes, "status = 'paid'")).toBe(false);
  });

  it('counts a message sent again only once, and ignores another venue’s', async () => {
    expect(await applyTakeawayEvent(fake({}, 'paid').db, venue, event)).toBe('duplicate');
    expect(await applyTakeawayEvent(fake({}).db, venue, { ...event, venueId: 3 })).toBe('unknown');
    expect(await applyTakeawayEvent(fake({}).db, venue, { ...event, billId: 8 })).toBe('unknown');
  });

  it('is not offered again once paid, refused or handed over', async () => {
    const settings = (o: Partial<typeof order>, paid: boolean) => {
      const { db } = fake(o, 'pending', paid);
      const query = (db as unknown as { query: ReturnType<typeof vi.fn> }).query;
      const inner = query.getMockImplementation() as (sql: string) => Promise<unknown[]>;
      query.mockImplementation(async (sql: string) =>
        sql.includes('online_pay') ? [{ online_pay: 1 }] : inner(sql),
      );
      return startTakeawayPay(db, venue, order.code, 'rk_test_x', 'https://x.test');
    };
    expect(await settings({}, true)).toEqual({ ok: false, error: 'takeawayPaid' });
    expect(await settings({ status: 'refused' }, false)).toMatchObject({ ok: false });
    expect(await settings({ status: 'done' }, false)).toMatchObject({ ok: false });
  });

  it('is never moved on by the staff while unpaid', () => {
    expect(NEXT.unpaid).toEqual([]);
    expect(Object.values(NEXT).flat()).not.toContain('unpaid');
  });

  it('says it is paid in the note the apps show', () => {
    const o = { note: 'no onion', paid: true } as TakeawayOrder;
    expect(markPaid([o], 'Paid online')[0]!.note).toBe('💳 ✅ Paid online · no onion');
    expect(markPaid([{ ...o, paid: false }], 'Paid online')[0]!.note).toBe('no onion');
  });

  it('is told apart from a bill in Stripe’s message', () => {
    const form = sessionForm({
      kind: 'takeaway',
      billId: 9,
      venueId: 2,
      venueName: 'Café',
      tableName: null,
      amount: 500_000,
      currency: 'HUF',
      successUrl: 'https://x.test/s',
      cancelUrl: 'https://x.test/c',
      expiresAt: 1,
    });
    expect(form.get('metadata[kind]')).toBe('takeaway');
    expect(form.get('client_reference_id')).toBe('takeaway-9');
    const read = readEvent(
      JSON.stringify({
        id: 'evt_1',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: event.sessionId,
            payment_status: 'paid',
            amount_total: 500_000,
            currency: 'huf',
            metadata: { bill: '9', venue: '2', kind: 'takeaway' },
          },
        },
      }),
    );
    expect(read).toMatchObject({ kind: 'paid', event: { payKind: 'takeaway', billId: 9 } });
  });

  it('tells no table when its card is declined', () => {
    const read = readEvent(
      JSON.stringify({
        id: 'evt_2',
        type: 'payment_intent.payment_failed',
        created: 10,
        data: { object: { metadata: { bill: '9', venue: '2', kind: 'takeaway' } } },
      }),
    );
    expect(read).toEqual({ kind: 'ignored' });
  });
});

describe('the smallest card payment', () => {
  it('is 175 Ft or about half of the currency', () => {
    expect(cardMinimum('HUF', 0)).toBe(175);
    expect(mayPayByCard(174, 'HUF', 0)).toBe(false);
    expect(mayPayByCard(175, 'HUF', 0)).toBe(true);
    expect(mayPayByCard(49, 'EUR', 2)).toBe(false);
    expect(mayPayByCard(50, 'EUR', 2)).toBe(true);
  });
});

describe('the minimum order with card payment', () => {
  it('is never below the smallest card charge', () => {
    expect(minimumOrder(0, 'may', 175)).toBe(175);
    expect(minimumOrder(100, 'required', 175)).toBe(175);
    expect(minimumOrder(2000, 'may', 175)).toBe(2000);
  });
  it('is the owner’s own without card payment', () => {
    expect(minimumOrder(0, 'off', 175)).toBe(0);
    expect(minimumOrder(100, 'off', 175)).toBe(100);
  });
});

describe('how an order was paid', () => {
  it('is the card payment when ordering, else what the staff recorded', () => {
    expect(paidBy({ paid: true, payment: 'card' })).toBe('online');
    expect(paidBy({ paid: false, payment: 'cash' })).toBe('cash');
    expect(paidBy({})).toBeNull();
  });
});

describe('the note of a payment made another way', () => {
  it('is a few words, never empty', () => {
    expect(cleanPayNote('  bank   transfer ')).toBe('bank transfer');
    expect(cleanPayNote(' x ')).toBeNull();
    expect(cleanPayNote(undefined)).toBeNull();
    expect(cleanPayNote('a'.repeat(200))).toHaveLength(120);
  });
});
