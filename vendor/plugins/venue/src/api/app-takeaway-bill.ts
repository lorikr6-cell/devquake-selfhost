import { isLocale } from '@devquake/ui';
import { localDayOf } from '@devquake/plugin-sdk';
import { localeOf, translator } from '../i18n';
import { jsonBody, ownerApi } from '../lib/api';
import { PAYMENTS, type Payment } from '../lib/bill';
import { billTakeaway } from '../lib/floor';
import { cleanPayNote } from '../lib/takeaway';
import { HttpError } from '../lib/http';
import { markPaid, takeawayList } from '../lib/takeaway-data';

// POST /api/app/takeaway/:id/bill { payment, lang? }: the owner's app twin of /api/floor/takeaway/:id/bill. `lang` is
// the app's language, for the word that stands on the bill in the table's place.
export const POST = ownerApi(async ({ request, params, db, ctx, venue, user }) => {
  const { payment, lang, note } = await jsonBody(request);
  if (!PAYMENTS.includes(payment as Payment)) throw new HttpError(400, 'payment');
  const t = translator(
    typeof lang === 'string' && isLocale(lang) ? lang : localeOf(ctx),
    'takeaway',
  );
  const billId = await billTakeaway(
    db,
    venue,
    Number(params.id),
    payment as Payment,
    user.displayName,
    localDayOf(new Date(), ctx.timeZone || 'UTC'),
    (kind) => t(kind === 'delivery' ? 'kindDelivery' : 'kindPickup'),
    cleanPayNote(note),
  );
  if (billId === null) throw new HttpError(409, 'takeawayAnswered');
  return {
    orders: markPaid(
      await takeawayList(db, venue.id),
      translator(localeOf(ctx), 'takeaway')('paidOnline'),
      translator(localeOf(ctx), 'takeaway')('takenOff'),
    ),
  };
});
