import { jsonBody, ownerApi } from '../lib/api';
import { checkCardInput } from '../lib/card-payments';
import { accountOf, saveAccount } from '../lib/card-payments-data';
import { HttpError } from '../lib/http';
import { secretKeyFrom } from '../lib/secret-box';

// PUT /api/venue/card-payments { apiKey?, webhookSecret?, enabled, remove? }: the venue's own Stripe keys for
// card payments at the table (owner only, ADR 0119). The keys are stored encrypted under VENUE_SECRET_KEY;
// without it the feature is off (409 `cardPayNoKey`). The answer only carries hints, never a key.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const key = secretKeyFrom();
  if (!key) throw new HttpError(409, 'cardPayNoKey');
  const input = checkCardInput(await jsonBody(request));
  if (!input) throw new HttpError(400, 'cardPaySettings');
  if (!(await saveAccount(db, venue.id, input, key))) throw new HttpError(400, 'cardPaySettings');
  return accountOf(db, venue.id);
});
