import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  PER_PHONE_OPEN,
  REQUESTS_MAX_OPEN,
  REQUESTS_PER_HOUR,
  guestCanCancel,
  type OnlineInput,
} from './booking';
import { TABLE_HOLD_MINUTES } from './reservations';
import { COLUMNS, toReservation, type Reservation, type Row } from './reservations-data';

type Db = Omit<PluginDatabase, 'transaction'>;

// Online booking in the venue's database (migration 0021): a guest's request is a reservation with the
// status `requested` and a random code; the venue accepts or declines it on the Reservations page.

/**
 * Stores a guest's request. Refused ('busy') when the venue already holds too many open requests or got
 * too many in the last hour, and ('tooMany') when this phone number already has its share of open
 * bookings still to come.
 */
export async function createOnlineRequest(
  db: Db,
  venueId: number,
  input: OnlineInput,
  code: string,
  today: string,
  /** Tables that fit and look free, snuggest first; empty when the venue has no tables. */
  candidates: { id: number; name: string }[],
  /** The guest's language, for the email with the venue's answer. */
  locale: string,
): Promise<'ok' | 'busy' | 'tooMany' | 'taken'> {
  const [open] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM reservations
      WHERE venue_id = ? AND status = 'requested' AND day >= ?`,
    [venueId, today],
  );
  if (Number(open?.n ?? 0) >= REQUESTS_MAX_OPEN) return 'busy';
  const [recent] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM reservations
      WHERE venue_id = ? AND source = 'online' AND created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR`,
    [venueId],
  );
  if (Number(recent?.n ?? 0) >= REQUESTS_PER_HOUR) return 'busy';
  const [same] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM reservations
      WHERE venue_id = ? AND source = 'online' AND phone = ? AND day >= ?
        AND status IN ('requested', 'booked')`,
    [venueId, input.phone, today],
  );
  if (Number(same?.n ?? 0) >= PER_PHONE_OPEN) return 'tooMany';
  if (candidates.length === 0) {
    await db.execute(
      `INSERT INTO reservations (venue_id, day, at_time, party_size, guest_name, phone, note, status,
                                 created_by, source, public_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'requested', 'online', 'online', ?)`,
      [
        venueId,
        input.day,
        input.time,
        input.partySize,
        input.guestName,
        input.phone,
        input.note,
        code,
      ],
    );
    return 'ok';
  }
  // The table is taken at the moment of asking, by one guarded statement: it inserts only when no other
  // active booking holds that table around this time, so two guests cannot get the same table.
  for (const table of candidates) {
    const r = await db.execute(
      `INSERT INTO reservations (venue_id, day, at_time, party_size, table_id, table_name, guest_name,
                                 phone, email, locale, note, status, created_by, source, public_code)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', 'online', 'online', ?
         FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM reservations
           WHERE venue_id = ? AND table_id = ? AND day = ?
             AND status IN ('requested', 'booked', 'seated')
             AND ABS(TIME_TO_SEC(TIMEDIFF(at_time, ?))) < ? * 60)`,
      [
        venueId,
        input.day,
        input.time,
        input.partySize,
        table.id,
        table.name,
        input.guestName,
        input.phone,
        input.email,
        input.email ? locale : null,
        input.note,
        code,
        venueId,
        table.id,
        input.day,
        input.time,
        TABLE_HOLD_MINUTES,
      ],
    );
    if (r.affectedRows === 1) return 'ok';
  }
  return 'taken';
}

/** The guest's booking by its code, with the venue's name and public address. */
export async function reservationByCode(
  db: Db,
  code: string,
): Promise<{ reservation: Reservation; venueId: number; venueName: string; slug: string } | null> {
  const [r] = await db.query<Row & { venue_id: number; venue_name: string; venue_slug: string }>(
    `SELECT ${COLUMNS}, venue_id,
            (SELECT name FROM venues WHERE venues.id = reservations.venue_id) AS venue_name,
            (SELECT slug FROM venues WHERE venues.id = reservations.venue_id) AS venue_slug
       FROM reservations WHERE public_code = ? AND source = 'online'`,
    [code],
  );
  return r
    ? {
        reservation: toReservation(r),
        venueId: Number(r.venue_id),
        venueName: r.venue_name,
        slug: r.venue_slug,
      }
    : null;
}

/** The guest cancels their own booking (a request or an accepted one still to come). */
export async function cancelByCode(db: Db, code: string, today: string): Promise<boolean> {
  const found = await reservationByCode(db, code);
  if (!found || !guestCanCancel(found.reservation.status, found.reservation.day, today))
    return false;
  const r = await db.execute(
    `UPDATE reservations SET status = 'cancelled'
      WHERE public_code = ? AND status IN ('requested', 'booked')`,
    [code],
  );
  return r.affectedRows === 1;
}

/** Requests waiting for the venue, from today on, soonest first (at most 100). */
export async function openRequests(db: Db, venueId: number, today: string): Promise<Reservation[]> {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM reservations
      WHERE venue_id = ? AND status = 'requested' AND day >= ? ORDER BY day, at_time, id LIMIT 100`,
    [venueId, today],
  );
  return rows.map(toReservation);
}

export async function requestCount(db: Db, venueId: number, today: string): Promise<number> {
  const [r] = await db.query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM reservations WHERE venue_id = ? AND status = 'requested' AND day >= ?`,
    [venueId, today],
  );
  return Number(r?.n ?? 0);
}
