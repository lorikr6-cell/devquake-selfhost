import { describe, expect, it, vi } from 'vitest';
import { apnsPayload, fcmMessage } from './phone-push';
import { recordDecline } from './stripe-data';

const event = { billId: 7, venueId: 2, reason: 'funds' as const, at: 1_000 };

/** A database that answers the earlier decline's time and whether the update took. */
function db(before: number | null, affectedRows: number) {
  return {
    query: vi.fn(async () => [{ at: before }]),
    execute: vi.fn(async () => ({ affectedRows, insertId: 0 })),
  } as never;
}

describe('a declined card alerts the staff', () => {
  it('for the first decline and again after a minute', async () => {
    expect(await recordDecline(db(null, 1), 2, event)).toBe(true);
    expect(await recordDecline(db(940, 1), 2, event)).toBe(true);
  });

  it('not within a minute, and not for a message sent again', async () => {
    expect(await recordDecline(db(941, 1), 2, event)).toBe(false);
    expect(await recordDecline(db(null, 0), 2, event)).toBe(false);
  });
});

describe('payment alerts on phones', () => {
  it('carry the table only and replace each other per bill', () => {
    const call = { kind: 'paid' as const, callId: 7, tableId: 3, tableName: 'T3' };
    expect(fcmMessage('x', call).message.android.collapse_key).toBe('paid-7');
    expect(apnsPayload({ ...call, kind: 'declined' }).aps.alert).toEqual({
      'title-loc-key': 'declined_push_title',
      'title-loc-args': ['T3'],
      'loc-key': 'declined_push_body',
    });
  });
});
