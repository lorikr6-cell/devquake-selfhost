import { jsonBody, ownerApi } from '../lib/api';
import { setLegal } from '../lib/data';
import { HttpError } from '../lib/http';
import { checkLegal } from '../lib/receipt';

// GET /api/venue/legal and PUT { legalName, address, taxId, regNo, phone, prefix, footer }: who the seller is on the
// printed payment note (EU invoices need the seller's name, address and tax number). Owner only.
export const GET = ownerApi(async ({ venue }) => venue.legal);

export const PUT = ownerApi(async ({ request, db, venue }) => {
  const checked = checkLegal(await jsonBody(request));
  if (!checked) throw new HttpError(400, 'legalPrefix');
  await setLegal(db, venue.id, checked);
  return checked;
});
