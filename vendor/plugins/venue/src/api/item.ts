import { badInput, jsonBody, ownerApi } from '../lib/api';
import { menuOf, removeItem, updateItem } from '../lib/data';
import { HttpError } from '../lib/http';
import { checkItem } from '../lib/model';

// PUT /api/items/:id: changes an item (price, allergens, available…); DELETE: removes it. A request with no
// `course` (the Windows and Linux apps before 0.52.0) keeps the item's course instead of resetting it to none.
export const PUT = ownerApi(async ({ request, params, db, venue }) => {
  const body = await jsonBody(request);
  const checked = checkItem(body, venue);
  if (!checked.ok) throw badInput(checked);
  const id = Number(params.id);
  if (body.course === undefined) {
    const current = (await menuOf(db, venue.id)).items.find((i) => i.id === id);
    if (current) checked.value.course = current.course;
  }
  if (!(await updateItem(db, venue.id, id, checked.value))) throw new HttpError(404, 'notFound');
  return menuOf(db, venue.id);
});

export const DELETE = ownerApi(async ({ params, db, venue }) => {
  if (!(await removeItem(db, venue.id, Number(params.id)))) throw new HttpError(404, 'notFound');
  return menuOf(db, venue.id);
});
