import type { PluginDatabase } from '@devquake/plugin-sdk';
import { isHeld } from './courses';
import { takeawayForStation } from './takeaway-data';
import type { Station } from './model';

// The kitchen, bar and coffee screens (venue migration 0007): what is still to make at a station,
// oldest first, and marking it made. Every function takes the venue from its caller.

type Db = Omit<PluginDatabase, 'transaction'>;

export const STATION_SCREENS = ['kitchen', 'bar', 'coffee'] as const satisfies readonly Station[];
export type StationScreen = (typeof STATION_SCREENS)[number];
export const isStation = (v: unknown): v is StationScreen =>
  STATION_SCREENS.includes(v as StationScreen);

export interface StationTicket {
  /** The bill's id; 0 for a takeaway or delivery order (then `takeawayId` is set). */
  billId: number;
  /** A takeaway or delivery order (0.102.0): its screen marks the whole part made (not line by line). */
  takeawayId?: number;
  tableName: string | null;
  lines: {
    id: number;
    name: string;
    qty: number;
    ready: number;
    note: string | null;
    addedBy: string;
    addedAt: string;
  }[];
  /** Lines of a course the waiter has not sent yet (courses, migration 0024): listed, not to make yet. */
  held: { id: number; name: string; qty: number; course: number }[];
  /** The oldest line's time (the ticket's age). */
  since: string;
}

/** Open bills' lines for a station that are not all made yet, one ticket per bill, oldest first. */
export async function stationTickets(
  db: Db,
  venueId: number,
  station: StationScreen,
): Promise<StationTicket[]> {
  const rows = await db.query<{
    id: number;
    bill_id: number;
    table_name: string | null;
    name: string;
    qty: number;
    ready: number;
    note: string | null;
    added_by: string;
    added_at: Date;
    course: number;
    fired: number;
  }>(
    `SELECT l.id, l.bill_id, b.table_name, l.name, l.qty, l.ready, l.note, l.added_by, l.added_at,
            l.course, b.courses_fired AS fired
       FROM bill_lines l JOIN bills b ON b.id = l.bill_id
      WHERE b.venue_id = ? AND b.status = 'open' AND l.station = ? AND l.ready < l.qty
      ORDER BY l.added_at, l.id LIMIT 300`,
    [venueId, station],
  );
  const tickets = new Map<number, StationTicket>();
  for (const r of rows) {
    const at = new Date(r.added_at).toISOString();
    const t = tickets.get(Number(r.bill_id)) ?? {
      billId: Number(r.bill_id),
      tableName: r.table_name,
      lines: [],
      held: [],
      since: at,
    };
    if (isHeld(Number(r.course), Number(r.fired))) {
      t.held.push({ id: Number(r.id), name: r.name, qty: Number(r.qty), course: Number(r.course) });
      tickets.set(t.billId, t);
      continue;
    }
    t.lines.push({
      id: Number(r.id),
      name: r.name,
      qty: Number(r.qty),
      ready: Number(r.ready),
      note: r.note,
      addedBy: r.added_by,
      addedAt: at,
    });
    tickets.set(t.billId, t);
  }
  // The ticket's age is its oldest line the stations can make now, not a held one.
  for (const t of tickets.values()) if (t.lines.length) t.since = t.lines[0]!.addedAt;
  // Accepted takeaway and delivery orders have no bill: their lines for this station come as tickets of their own.
  for (const o of await takeawayForStation(db, venueId, station))
    tickets.set(-o.id, {
      billId: 0,
      takeawayId: o.id,
      tableName: `${o.kind === 'delivery' ? '🛵' : '🛍️'} ${o.name}${o.wanted ? ` ⏰ ${o.wanted}` : ''}`,
      lines: o.lines.map((l, i) => ({
        id: -(o.id * 100 + i),
        name: l.name,
        qty: l.qty,
        ready: 0,
        note: l.note,
        addedBy: '',
        addedAt: o.at,
      })),
      held: [],
      since: o.at,
    });
  return [...tickets.values()].sort((a, b) => a.since.localeCompare(b.since));
}

/** Marks a line (all of it) or a whole ticket made at its station, on an open bill. */
export async function markReady(
  db: Db,
  venueId: number,
  target: { lineId: number } | { billId: number; station: StationScreen },
) {
  if ('lineId' in target) {
    await db.execute(
      `UPDATE bill_lines l JOIN bills b ON b.id = l.bill_id
          SET l.ready = l.qty, l.ready_at = UTC_TIMESTAMP()
        WHERE l.id = ? AND b.venue_id = ? AND b.status = 'open'`,
      [target.lineId, venueId],
    );
    return;
  }
  await db.execute(
    `UPDATE bill_lines l JOIN bills b ON b.id = l.bill_id
        SET l.ready = l.qty, l.ready_at = UTC_TIMESTAMP()
      WHERE b.id = ? AND b.venue_id = ? AND b.status = 'open' AND l.station = ? AND l.ready < l.qty
        AND (l.course = 0 OR l.course <= b.courses_fired)`,
    [target.billId, venueId, target.station],
  );
}

/** Minutes since an ISO time (the ticket's age on the screen). */
export const minutesSince = (iso: string, now: number = Date.now()) =>
  Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
