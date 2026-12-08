import { jsonBody } from '../lib/api';
import { floorApi } from '../lib/floor-api';
import { NAME_MAX, POINT_KINDS, checkLimits, isTemp, type PointKind } from '../lib/haccp';
import { addPoint, addPreset, listPoints } from '../lib/haccp-data';
import { HttpError } from '../lib/http';
import { translator, localeOf } from '../i18n';

// POST /api/floor/hygiene/points { kind, name, min?, max? } adds a point (min and max in degrees,
// the kind's usual limits when empty); { preset: true } adds the usual points to an empty list.
// Owner or manager.
export const POST = floorApi(async ({ request, db, ctx, venue, actor }) => {
  if (actor.role !== 'owner' && actor.role !== 'manager') throw new HttpError(403, 'notManager');
  const body = await jsonBody(request);
  if (body.preset === true) {
    const t = translator(localeOf(ctx), 'hygiene.preset');
    await addPreset(db, venue.id, {
      fridge: t('fridge'),
      freezer: t('freezer'),
      opening: t('opening'),
      closing: t('closing'),
    });
  } else {
    const kind = POINT_KINDS.includes(body.kind as PointKind) ? (body.kind as PointKind) : null;
    const name = typeof body.name === 'string' ? body.name.replace(/\s+/g, ' ').trim() : '';
    if (!kind || !name || name.length > NAME_MAX || /[<>]/.test(name))
      throw new HttpError(400, 'haccpPoint');
    const limits = isTemp(kind) ? checkLimits(kind, body) : null;
    if (isTemp(kind) && !limits) throw new HttpError(400, 'haccpLimits');
    await addPoint(db, venue.id, kind, name, limits);
  }
  return { points: await listPoints(db, venue.id) };
});
