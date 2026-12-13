import {
  DEFAULT_LOCALE,
  createTranslator,
  isLocale,
  type Locale,
  type Messages,
  type Translate,
} from '@devquake/ui';
import { clockTexts } from './clock';
import { rotaTexts } from './rota';
import { bookingTexts } from './booking';
import { coursesTexts } from './courses';
import { happyTexts } from './happy';
import { giftTexts } from './gift';
import { loyaltyTexts } from './loyalty';
import { manualTexts } from './manual';
import { receiptTexts } from './receipt';
import { reportTexts } from './reports';
import { screens } from './screens';
import { supplierTexts } from './suppliers';
import { supportTexts } from './support';
import { cardpayTexts } from './cardpay';
import { feedbackTexts } from './feedback';
import { landingTexts } from './landing';
import { takeawayTexts } from './takeaway';
import { tips } from './tips';
import { vipTexts } from './vip';

// The app's texts in every language (ADR 0011). The host gives each page and API call the
// visitor's language in ctx.locale; the layout hands the catalog to client components.

// The suppliers' and clocking error texts join the app's `errors`.
const catalogOf = (l: Locale): Messages => {
  const reservations = screens[l].reservations as Messages;
  const added = bookingTexts[l].reservations as Messages;
  return {
    ...screens[l],
    ...tips[l],
    ...supplierTexts[l],
    ...clockTexts[l],
    ...rotaTexts[l],
    courses: coursesTexts[l].courses as Messages,
    happy: happyTexts[l].happy as Messages,
    gift: giftTexts[l].gift as Messages,
    loyalty: loyaltyTexts[l].loyalty as Messages,
    manual: manualTexts[l].manual as Messages,
    support: supportTexts[l].support as Messages,
    cardpay: cardpayTexts[l].cardpay as Messages,
    feedback: feedbackTexts[l].feedback as Messages,
    landing: landingTexts[l].landing as Messages,
    takeaway: takeawayTexts[l].takeaway as Messages,
    vip: vipTexts[l].vip as Messages,
    receipt: receiptTexts[l].receipt as Messages,
    rep: reportTexts[l].rep as Messages,
    booking: bookingTexts[l].booking as Messages,
    // Online booking adds texts to the reservations page: its namespace and its `status` merge.
    reservations: {
      ...reservations,
      ...added,
      status: { ...(reservations.status as Messages), ...(added.status as Messages) },
    },
    errors: {
      ...(screens[l].errors as Messages),
      ...(supplierTexts[l].errors as Messages),
      ...(clockTexts[l].errors as Messages),
      ...(rotaTexts[l].errors as Messages),
      ...(bookingTexts[l].errors as Messages),
      ...(coursesTexts[l].errors as Messages),
      ...(happyTexts[l].errors as Messages),
      ...(giftTexts[l].errors as Messages),
      ...(loyaltyTexts[l].errors as Messages),
      ...(supportTexts[l].errors as Messages),
      ...(cardpayTexts[l].errors as Messages),
      ...(feedbackTexts[l].errors as Messages),
      ...(landingTexts[l].errors as Messages),
      ...(takeawayTexts[l].errors as Messages),
      ...(receiptTexts[l].errors as Messages),
    },
  };
};

const CATALOGS = Object.fromEntries(
  (Object.keys(screens) as Locale[]).map((l) => [l, catalogOf(l)]),
) as Record<Locale, Messages>;

/** Every text of the app in one language (for the layout's I18nProvider). */
export function appMessages(locale: Locale): Messages {
  return CATALOGS[locale];
}

/** The English texts, used for keys a translation lacks. */
export const FALLBACK_MESSAGES = CATALOGS[DEFAULT_LOCALE];

/** t('key', params) in `locale`; with `namespace`, keys are relative to it. */
export function translator(locale: Locale, namespace?: string): Translate {
  const t = createTranslator(locale, CATALOGS[locale], FALLBACK_MESSAGES);
  return namespace ? (key, params) => t(`${namespace}.${key}`, params) : t;
}

/** The page language from the plugin context (English when the host does not say). */
export function localeOf(ctx: { locale?: string }): Locale {
  return isLocale(ctx.locale) ? ctx.locale : DEFAULT_LOCALE;
}
