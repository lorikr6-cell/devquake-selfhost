import { badInput, jsonBody, ownerApi } from '../lib/api';
import { checkDesign, saveDesign } from '../lib/design';
import { ownFonts } from '../lib/menu-fonts-data';

// PUT /api/menu/design: the menu's look (title, font, colours, panel, columns, what to show).
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const customIds = (await ownFonts(db, venue.id)).map((f) => f.id);
  const checked = checkDesign(await jsonBody(request), customIds);
  if (!checked.ok) throw badInput(checked);
  await saveDesign(db, venue.id, checked.value);
});
