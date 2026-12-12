import { jsonBody, ownerApi } from '../lib/api';
import { checkCardInput } from '../lib/card-payments';
import { accountOf, saveAccount } from '../lib/card-payments-data';
import { HttpError } from '../lib/http';
import { clearOnlineFlag } from '../lib/stripe-data';
import { secretKeyFrom } from '../lib/secret-box';

// PUT /api/venue/card-payments { apiKey?, webhookSecret?, enabled, remove? }: the venue's own Stripe keys for
// card payments at the table (owner only, ADR 0119). The keys are stored encrypted under VENUE_SECRET_KEY;
// without it the feature is off (409 `cardPayNoKey`). The answer only carries hints, never a key.
export const PUT = ownerApi(async ({ request, db, venue }) => {
  const key = secretKeyFrom();
  if (!key) throw new HttpError(409, 'cardPayNoKey');
  const body = await jsonBody(request);
  // The owner has dealt with a payment that needed attention (refunded it in Stripe): clear its flag.
  if (typeof body.clearFlag === 'number' && Number.isInteger(body.clearFlag)) {
    await clearOnlineFlag(db, venue.id, body.clearFlag);
    return accountOf(db, venue.id);
  }
  const input = checkCardInput(body);
  if (!input) throw new HttpError(400, 'cardPaySettings');
  if (!(await saveAccount(db, venue.id, input, key))) throw new HttpError(400, 'cardPaySettings');
  return accountOf(db, venue.id);
});
