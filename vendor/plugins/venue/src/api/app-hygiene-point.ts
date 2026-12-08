import { ownerApi } from '../lib/api';
import { removePoint } from '../lib/haccp-data';
import { HttpError } from '../lib/http';

// DELETE /api/app/hygiene/points/:id: removes a point; its past checks stay in the log.
export const DELETE = ownerApi(async ({ params, db, venue }) => {
  if (!(await removePoint(db, venue.id, Number(params.id)))) throw new HttpError(404, 'notFound');
});
