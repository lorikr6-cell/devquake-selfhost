// The email address a takeaway guest left to hear the venue's answer (migration 0061). Kept until the order is
// handed over, refused or cancelled, and never part of the order lists. Everything works without the columns: the
// guest then only gets the first email.

import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/** True when the address is kept, so the venue's answer will be emailed. */
export async function keepGuestContact(
  db: Db,
  venueId: number,
  orderId: number,
  contact: { email: string; locale: string; timeZone: string },
): Promise<boolean> {
  try {
    await db.execute(
      `UPDATE takeaway_orders SET guest_email = ?, guest_locale = ?, guest_tz = ?
        WHERE id = ? AND venue_id = ?`,
      [contact.email, contact.locale, contact.timeZone.slice(0, 64), orderId, venueId],
    );
    return true;
  } catch {
    return false;
  }
}

export async function forgetGuestContact(db: Db, venueId: number, orderId: number) {
  await db
    .execute(
      `UPDATE takeaway_orders SET guest_email = NULL, guest_locale = NULL, guest_tz = NULL
        WHERE id = ? AND venue_id = ?`,
      [orderId, venueId],
    )
    .catch(() => undefined);
}

/** The scheduled run: an order nobody finished does not keep its address. */
export async function deleteOldGuestContacts(db: Db) {
  await db
    .execute(
      `UPDATE takeaway_orders SET guest_email = NULL, guest_locale = NULL, guest_tz = NULL
        WHERE guest_email IS NOT NULL AND created_at < UTC_TIMESTAMP() - INTERVAL 2 DAY`,
    )
    .catch(() => undefined);
}
