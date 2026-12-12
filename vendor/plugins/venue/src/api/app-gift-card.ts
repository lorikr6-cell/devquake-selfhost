import { ownerApi } from '../lib/api';
import { voidCard } from '../lib/gift-data';
import { HttpError } from '../lib/http';

// DELETE /api/app/gift-cards/:id cancels a card; what was left on it is gone (the owner gives it back or not,
// outside the app). Same as the floor's route, for the owner's Windows and Linux apps.
export const DELETE = ownerApi(async ({ params, db, venue }) => {
  const id = Number(params.id);
  if (!Number.isSafeInteger(id) || id <= 0 || !(await voidCard(db, venue.id, id)))
    throw new HttpError(404, 'notFound');
  return { ok: true };
});
