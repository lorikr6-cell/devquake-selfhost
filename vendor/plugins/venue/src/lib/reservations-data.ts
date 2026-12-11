import type { PluginDatabase } from '@devquake/plugin-sdk';
import {
  RESERVATION_KEEP_DAYS,
  type ReservationInput,
  type ReservationStatus,
} from './reservations';

type Db = Omit<PluginDatabase, 'transaction'>;

// Reservations (venue migration 0015), always for one venue.

export interface Reservation {
  id: number;
  day: string;
  time: string;
  partySize: number;
  tableId: number | null;
  tableName: string | null;
  guestName: string;
  phone: string | null;
  note: string | null;
  status: ReservationStatus;
  createdBy: string;
  /** Made by the venue's staff, or requested by the guest on the public page. */
  source: 'staff' | 'online';
}

export interface Row {
  id: number;
  day: string;
  time: string;
  party_size: number;
  table_id: number | null;
  table_name: string | null;
  guest_name: string;
  phone: string | null;
  note: string | null;
  status: ReservationStatus;
  created_by: string;
  source: 'staff' | 'online';
}

export const COLUMNS = `id, DATE_FORMAT(day, '%Y-%m-%d') AS day, TIME_FORMAT(at_time, '%H:%i') AS time,
  party_size, table_id, table_name, guest_name, phone, note, status, created_by, source`;

export const toReservation = (r: Row): Reservation => ({
  id: Number(r.id),
  day: r.day,
  time: r.time,
  partySize: Number(r.party_size),
  tableId: r.table_id === null ? null : Number(r.table_id),
  tableName: r.table_name,
  guestName: r.guest_name,
  phone: r.phone,
  note: r.note,
  status: r.status,
  createdBy: r.created_by,
  source: r.source,
});

export async function reservationsOfDay(db: Db, venueId: number, day: string) {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM reservations WHERE venue_id = ? AND day = ? ORDER BY at_time, id`,
    [venueId, day],
  );
  return rows.map(toReservation);
}

/** The number of active bookings per day for a span (the day picker's hint). */
export async function bookingsPerDay(db: Db, venueId: number, from: string, to: string) {
  const rows = await db.query<{ day: string; n: number }>(
    `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, COUNT(*) AS n FROM reservations
      WHERE venue_id = ? AND day BETWEEN ? AND ? AND status IN ('booked', 'seated')
      GROUP BY day`,
    [venueId, from, to],
  );
  return Object.fromEntries(rows.map((r) => [r.day, Number(r.n)]));
}

/** The table's name, when it belongs to the venue (null for no table or a stranger's table). */
async function tableNameOf(db: Db, venueId: number, tableId: number | null) {
  if (tableId === null) return { ok: true as const, name: null };
  const [t] = await db.query<{ name: string }>(
    'SELECT name FROM venue_tables WHERE id = ? AND venue_id = ?',
    [tableId, venueId],
  );
  return t ? { ok: true as const, name: t.name } : { ok: false as const, name: null };
}

export async function addReservation(
  db: Db,
  venueId: number,
  input: ReservationInput,
  by: string,
): Promise<'ok' | 'noTable'> {
  const table = await tableNameOf(db, venueId, input.tableId);
  if (!table.ok) return 'noTable';
  await db.execute(
    `INSERT INTO reservations (venue_id, day, at_time, party_size, table_id, table_name, guest_name,
                               phone, note, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      venueId,
      input.day,
      input.time,
      input.partySize,
      input.tableId,
      table.name,
      input.guestName,
      input.phone,
      input.note,
      by,
    ],
  );
  return 'ok';
}

export async function updateReservation(
  db: Db,
  venueId: number,
  id: number,
  input: ReservationInput,
): Promise<'ok' | 'noTable' | 'notFound'> {
  const table = await tableNameOf(db, venueId, input.tableId);
  if (!table.ok) return 'noTable';
  const r = await db.execute(
    `UPDATE reservations SET day = ?, at_time = ?, party_size = ?, table_id = ?, table_name = ?,
            guest_name = ?, phone = ?, note = ? WHERE id = ? AND venue_id = ?`,
    [
      input.day,
      input.time,
      input.partySize,
      input.tableId,
      table.name,
      input.guestName,
      input.phone,
      input.note,
      id,
      venueId,
    ],
  );
  return r.affectedRows === 1 ? 'ok' : 'notFound';
}

export async function setReservationStatus(
  db: Db,
  venueId: number,
  id: number,
  status: ReservationStatus,
) {
  const r = await db.execute('UPDATE reservations SET status = ? WHERE id = ? AND venue_id = ?', [
    status,
    id,
    venueId,
  ]);
  return r.affectedRows === 1;
}

export async function deleteReservation(db: Db, venueId: number, id: number) {
  const r = await db.execute('DELETE FROM reservations WHERE id = ? AND venue_id = ?', [
    id,
    venueId,
  ]);
  return r.affectedRows === 1;
}

/** The scheduled run: a guest's name and phone are not kept after the day has passed. */
export async function deleteOldReservations(db: Db) {
  await db.execute('DELETE FROM reservations WHERE day < CURDATE() - INTERVAL ? DAY LIMIT 5000', [
    RESERVATION_KEEP_DAYS,
  ]);
}
