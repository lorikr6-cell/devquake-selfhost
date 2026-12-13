// Telling the staff about a guest's payment when the table's screen is not open: browser notifications
// (language-free: a card, a mark, the table and the amount) and the waiters' phones that know the kind (the
// table's name only, the app writes the text). Who hears it is the usual rule: the table's waiter, else the
// waiters and managers on shift (and the owner's browser), this venue only; never kitchen or bar.

import type { PluginDatabase } from '@devquake/plugin-sdk';
import { billTotals } from './bill';
import { pushCall } from './calls';
import type { Venue } from './data';
import { billOfVenue } from './floor';
import { formatMinor } from './model';
import { pushPhones } from './phones';

async function tell(
  db: PluginDatabase,
  venue: Venue,
  billId: number,
  kind: 'paid' | 'declined',
): Promise<void> {
  const bill = await billOfVenue(db, venue.id, billId);
  if (!bill) return;
  const table = bill.tableName ?? venue.name;
  const who = { tableId: bill.tableId ?? 0, waiterStaffId: bill.waiterStaffId ?? null };
  let body = '';
  // A paid bill opens its note ready to print; a declined card opens the table, where the reason pops up.
  let url = `/receipt/${bill.id}?print=1`;
  if (kind === 'paid') {
    const total = billTotals(bill.lines, venue.tips, bill.tip, bill.discount).total;
    body = `${formatMinor(total, venue.decimals)} ${venue.currency}`;
  } else {
    const [t] = await db.query<{ code: string }>(
      'SELECT code FROM venue_tables WHERE id = ? AND venue_id = ?',
      [who.tableId, venue.id],
    );
    url = t ? `/t/${t.code}` : '/floor';
  }
  await Promise.all([
    pushCall(db, venue.id, who, {
      title: `💳 ${kind === 'paid' ? '✓' : '✖'} ${table}`,
      body,
      url,
      tag: `${kind}-${bill.id}`,
    }).catch(() => undefined),
    pushPhones(
      db,
      venue.id,
      {
        id: bill.id,
        tableId: who.tableId,
        tableName: table,
        waiterStaffId: who.waiterStaffId,
      },
      kind,
    ).catch(() => undefined),
  ]);
}

/** The guests paid the bill online (the whole of it, or the last share). Never fails the payment. */
export const tellPaid = (db: PluginDatabase, venue: Venue, billId: number) =>
  tell(db, venue, billId, 'paid').catch(() => undefined);

/** A guest's card was declined on an open bill. The reason is not sent: it is on the table's screen. */
export const tellDeclined = (db: PluginDatabase, venue: Venue, billId: number) =>
  tell(db, venue, billId, 'declined').catch(() => undefined);
