// The emails a takeaway guest may ask for: the order number and a link to their order (0.125.0), then the venue's
// answer (0.126.0). Pure and tested. Nothing the guest typed goes into an email, so the order form cannot be used to
// send someone else a message.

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
    /** The time asked for, "HH:MM". */
    wanted?: string;
    /** The address is kept, so the venue's answer follows by email. */
    willAnswer: boolean;
  },
) {
  const venue = safeVar(order.venue);
  const items = order.lines.map((l) => `${l.qty} × ${safeVar(l.name)}`).join(', ');
  return {
    subject: t('mailSubject', { venue, number: order.number }).slice(0, 120),
    heading: t('mailHeading', { number: order.number }),
    paragraphs: [
      [
        t(order.payFirst ? 'mailPayFirst' : 'mailReceived', { venue }),
        order.wanted ? t('mailWanted', { time: order.wanted }) : '',
      ]
        .filter(Boolean)
        .join(' '),
      t('mailItems', { items, total: order.total }).slice(0, 600),
      t('mailShow'),
      ...(order.willAnswer ? [t('mailAgain')] : []),
    ],
    footer: t('mailFooter', { venue }).slice(0, 300),
  };
}

export type Answer = 'accepted' | 'refused' | 'cancelled';

const SUBJECT = {
  accepted: ['mailAcceptedSubject', 'mailAcceptedHeading', 'mailAccepted'],
  refused: ['mailRefusedSubject', 'mailRefusedHeading', 'mailRefused'],
  cancelled: ['mailCancelledSubject', 'mailCancelledHeading', 'mailCancelled'],
} as const;

export function answerEmail(
  t: Translate,
  order: {
    venue: string;
    number: string;
    answer: Answer;
    /** The time it should be ready, already written in the guest's time zone. */
    readyAt: string | null;
    /** Why the venue cancelled it, as the staff typed it. */
    reason: string | null;
    /** It was paid by card when ordering and the money goes back. */
    moneyBack: boolean;
  },
) {
  const venue = safeVar(order.venue);
  const [subject, heading, first] = SUBJECT[order.answer];
  const reason = (order.reason ?? '').replace(/(https?:\/\/|www\.)\S*/gi, '').trim();
  const paragraphs = [t(first, { venue })];
  if (order.answer === 'accepted') {
    if (order.readyAt) paragraphs.push(t('mailReadyAt', { time: order.readyAt }));
    paragraphs.push(t('mailQr'));
  }
  if (reason) paragraphs.push(t('mailReason', { reason }).slice(0, 600));
  if (order.moneyBack) paragraphs.push(t('mailMoneyBack'));
  return {
    subject: t(subject, { venue, number: order.number }).slice(0, 120),
    heading: t(heading, { number: order.number }),
    paragraphs,
    footer: t('mailFooter', { venue }).slice(0, 300),
  };
}
