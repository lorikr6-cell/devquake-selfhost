import { localDayOf } from '@devquake/plugin-sdk';
import { jsonBody } from '../lib/api';
import { VOID_REASON_MAX } from '../lib/bill';
import { billView } from '../lib/bill-view';
import { billOfVenue, voidLine } from '../lib/floor';
import { floorApi } from '../lib/floor-api';
import { HttpError } from '../lib/http';

// POST /api/floor/lines/:id/void { billId, reason }: the owner or a manager takes off a line that
// was already brought (sent back, found wrong), with the reason; it shows in the day's closing.
export const POST = floorApi(async ({ request, params, db, ctx, venue, actor }) => {
  if (actor.role !== 'owner' && actor.role !== 'manager') throw new HttpError(403, 'notManager');
  const body = await jsonBody(request);
  const reason = typeof body.reason === 'string' ? body.reason.replace(/\s+/g, ' ').trim() : '';
  if (!reason || reason.length > VOID_REASON_MAX) throw new HttpError(400, 'voidReason');
  const day = localDayOf(new Date(), ctx.timeZone || 'UTC');
  if (!(await voidLine(db, venue.id, Number(params.id), reason, actor.name, day)))
    throw new HttpError(409, 'lineNotBrought');
  const bill = await billOfVenue(db, venue.id, Number(body.billId));
  return { bill: bill ? billView(bill, venue) : null };
});
