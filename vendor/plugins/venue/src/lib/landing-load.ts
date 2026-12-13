import type { PluginPageProps } from '@devquake/plugin-sdk';
import { TABLE_CODE } from './bill';
import { venueBySlug, type Venue } from './data';
import { closedDemo } from './demo-access';
import { tableByCode } from './floor';
import { lastOrderOfTable } from './guest-orders';
import { landingOf } from './landing-data';
import type { Landing } from './landing';

type Ctx = PluginPageProps['ctx'];
type Db = NonNullable<Ctx['db']>;

/**
 * The venue and its page settings when the page is online; null when there is no such venue, it is switched off or it
 * is a demo this visitor may not see (`tableCode`: the `?t=` of the address).
 */
export async function loadLanding(
  ctx: Ctx,
  slug: string | undefined,
  tableCode?: string | string[],
): Promise<{ venue: Venue; landing: Landing } | null> {
  if (!ctx.db) return null;
  const venue = await venueBySlug(ctx.db, slug ?? '').catch(() => null);
  if (!venue || (await closedDemo(ctx.db, ctx, venue, tableCode))) return null;
  const landing = await landingOf(ctx.db, venue.id);
  return landing.enabled ? { venue, landing } : null;
}

/** The table a guest came from (`?t=<sticker code>`), when it is a table of this venue; else null. */
export async function guestTable(
  db: Db,
  venue: Venue,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<{ code: string; id: number; name: string } | null> {
  const code = typeof searchParams.t === 'string' ? searchParams.t : '';
  if (!TABLE_CODE.test(code)) return null;
  const table = await tableByCode(db, code).catch(() => null);
  return table && table.venueId === venue.id ? { code, id: table.id, name: table.name } : null;
}

/** The table's latest order as the guest sees it (for the status bar), or null. */
export async function orderView(db: Db, venueId: number, tableId: number) {
  const o = await lastOrderOfTable(db, venueId, tableId).catch(() => null);
  return o
    ? {
        status: o.status,
        at: o.createdAt,
        by: o.answeredBy,
        lines: o.lines.map((l) => ({ name: l.name, qty: l.qty })),
      }
    : null;
}
