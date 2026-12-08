import { floorApi } from '../lib/floor-api';
import { removePoint } from '../lib/haccp-data';
import { HttpError } from '../lib/http';

// DELETE /api/floor/hygiene/points/:id: removes a point (owner or manager); its past checks stay.
export const DELETE = floorApi(async ({ params, db, venue, actor }) => {
  if (actor.role !== 'owner' && actor.role !== 'manager') throw new HttpError(403, 'notManager');
  if (!(await removePoint(db, venue.id, Number(params.id)))) throw new HttpError(404, 'notFound');
});
