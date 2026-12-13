// The one email a takeaway guest may ask for (0.125.0): the order number and a link to their order. Pure and tested.
// The address is used for this send only and never stored by Venue. Nothing the guest typed goes into the email, so
// the order form cannot be used to send someone else a message.

import { safeVar, type Translate } from './booking-mail';

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

/** The typed address: null when left empty, undefined when it cannot be one. */
export function guestEmail(raw: unknown): string | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  const email = raw.trim();
  if (email === '') return null;
  return email.length <= 254 && EMAIL.test(email) ? email : undefined;
}

export function orderEmail(
  t: Translate,
  order: {
    venue: string;
    number: string;
    lines: { qty: number; name: string }[];
    total: string;
    /** The venue takes the order only once the card payment is through. */
    payFirst: boolean;
  },
) {
  const venue = safeVar(order.venue);
  const items = order.lines.map((l) => `${l.qty} × ${safeVar(l.name)}`).join(', ');
  return {
    subject: t('mailSubject', { venue, number: order.number }).slice(0, 120),
    heading: t('mailHeading', { number: order.number }),
    paragraphs: [
      t(order.payFirst ? 'mailPayFirst' : 'mailReceived', { venue }),
      t('mailItems', { items, total: order.total }).slice(0, 600),
      t('mailShow'),
    ],
    footer: t('mailFooter', { venue }).slice(0, 300),
  };
}
