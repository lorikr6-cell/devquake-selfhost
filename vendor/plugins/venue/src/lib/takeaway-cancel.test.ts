import { describe, expect, it, vi } from 'vitest';
import type { PluginDatabase } from '@devquake/plugin-sdk';
import { refundSession } from './stripe-api';
import { cancelTakeaway, cleanReason } from './takeaway-cancel-data';
import { markPaid, type TakeawayOrder } from './takeaway-data';
import type { Venue } from './data';

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A database whose order row is `order`; it records what is written. */
function fakeDb(order: Record<string, unknown> | null, paid = false) {
  const writes: { sql: string; args: unknown[] }[] = [];
  const db = {
    query: vi.fn(async (sql: string) => {
      if (sql.includes('FOR UPDATE')) return order ? [order] : [];
      if (sql.includes('takeaway_pays')) return paid ? [{ x: 1 }] : [];
      return [];
    }),
    execute: vi.fn(async (sql: string, args: unknown[]) => {
      writes.push({ sql, args });
      return { affectedRows: 1, insertId: 1 };
    }),
    transaction: (fn: (tx: unknown) => unknown) => fn(db),
  };
  return { db: db as unknown as PluginDatabase, writes };
}

const venue = { id: 1 } as Venue;
const open = { status: 'accepted', items: '[]', bill_id: null, made: '', cancelled_at: null };

describe('cancelling a takeaway order', () => {
  it('needs a reason in words', () => {
    expect(cleanReason('  out   of milk ')).toBe('out of milk');
    expect(cleanReason(' x ')).toBeNull();
    expect(cleanReason(undefined)).toBeNull();
  });

  it('cancels an accepted order; a paid one is to be refunded', async () => {
    const free = fakeDb(open);
    expect(await cancelTakeaway(free.db, venue, 5, 'no milk', 'Ana', '2026-12-13')).toEqual({
      moneyBack: null,
    });
    expect(free.writes[0]!.args[0]).toBe('cancelled');
    const paid = fakeDb({ ...open, status: 'ready' }, true);
    expect(await cancelTakeaway(paid.db, venue, 5, 'no milk', 'Ana', '2026-12-13')).toEqual({
      moneyBack: 'due',
    });
  });

  it('leaves waiting, refused and already cancelled orders alone', async () => {
    for (const order of [
      { ...open, status: 'waiting' },
      { ...open, status: 'refused' },
      { ...open, cancelled_at: new Date() },
      null,
    ]) {
      const f = fakeDb(order);
      expect(await cancelTakeaway(f.db, venue, 5, 'why', 'Ana', '2026-12-13')).toBeNull();
      expect(f.writes).toEqual([]);
    }
  });

  it('refunds the payment of the checkout session, once', async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('checkout')
        ? reply(200, { payment_intent: 'pi_1' })
        : reply(200, { status: 'succeeded' }),
    );
    expect(await refundSession('rk_test_x', 'cs_1', fetcher as typeof fetch)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const again = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('checkout')
        ? reply(200, { payment_intent: 'pi_1' })
        : reply(400, { error: { code: 'charge_already_refunded' } }),
    );
    expect(await refundSession('rk_test_x', 'cs_1', again as typeof fetch)).toBe(true);
  });

  it('says no when the key may not refund', async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('checkout')
        ? reply(200, { payment_intent: 'pi_1' })
        : reply(403, { error: { message: 'permission' } }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await refundSession('rk_test_x', 'cs_1', fetcher as typeof fetch)).toBe(false);
  });

  it('reads as refused, with the reason, in the apps', () => {
    const order = { status: 'cancelled', cancelReason: 'no milk', note: null } as TakeawayOrder;
    expect(markPaid([order], 'Paid online')[0]).toMatchObject({
      status: 'refused',
      note: '↩️ no milk',
    });
  });
});
