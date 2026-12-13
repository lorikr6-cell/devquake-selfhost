// A demo venue's pages are its owner's own: its name is guessable, and a stranger must not send it a test order or
// mistake it for a real café. The guest links that hold a random code (table stickers, an order, a booking, a bill)
// stay open to whoever has the code, so the owner can try them on a phone that is not signed in.

import type { PluginContext, PluginDatabase as Db } from '@devquake/plugin-sdk';
import { TABLE_CODE } from './bill';
import { venuesOfOwner, type Venue } from './data';
import { tableByCode } from './floor';

/**
 * Whether a page or request reached by the venue's name is closed to this visitor: the venue is a demo and the visitor
 * is neither its signed-in owner nor at one of its tables (`tableCode`, the sticker's code from the address).
 */
export async function closedDemo(
  db: Db,
  ctx: Pick<PluginContext, 'user'>,
  venue: Pick<Venue, 'id' | 'isDemo'>,
  tableCode?: unknown,
): Promise<boolean> {
  if (!venue.isDemo) return false;
  if (ctx.user && (await venuesOfOwner(db, ctx.user.id)).demo?.id === venue.id) return false;
  if (typeof tableCode !== 'string' || !TABLE_CODE.test(tableCode)) return true;
  const table = await tableByCode(db, tableCode).catch(() => null);
  return table?.venueId !== venue.id;
}
