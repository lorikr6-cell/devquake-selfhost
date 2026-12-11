// The emails a guest gets when the venue answers an online booking request (pure, tested). The owner may
// write the text of each answer; empty means the friendly default of the app in the guest's language.
// The host refuses web addresses in an app's email texts, so none may get in (not even from a guest's name).

export const MAIL_TEXT_MAX = 1500;
export const MAIL_PARAGRAPH_MAX = 600;
export const MAIL_PARAGRAPHS_MAX = 4;
/** The words an owner may put between curly brackets in the text. */
export const MAIL_PLACEHOLDERS = ['name', 'day', 'time', 'party', 'venue'] as const;

const WEB_ADDRESS = /(https?:\/\/|www\.)\S*/gi;

export interface MailTexts {
  accept: string | null;
  decline: string | null;
}

/** The paragraphs of an owner's text: lines, empty ones dropped. */
export const paragraphsOf = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** An owner's text from a request body: empty gives null (the default), a bad text gives undefined. */
export function mailTextInput(raw: unknown): string | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  const text = raw.trim();
  if (text === '') return null;
  const paragraphs = paragraphsOf(text);
  if (
    text.length > MAIL_TEXT_MAX ||
    paragraphs.length > MAIL_PARAGRAPHS_MAX ||
    paragraphs.some((p) => p.length > MAIL_PARAGRAPH_MAX) ||
    new RegExp(WEB_ADDRESS.source, 'i').test(text)
  )
    return undefined;
  return text;
}

export interface MailVars {
  name: string;
  day: string;
  time: string;
  party: string;
  venue: string;
}

/** A value that may go into an email text: no web address, one line, bounded. */
export const safeVar = (v: string): string =>
  v.replace(WEB_ADDRESS, '').replace(/\s+/g, ' ').trim().slice(0, 80);

/** Replaces {name}, {day}, {time}, {party} and {venue}; unknown words stay as they are. */
export function fill(text: string, vars: MailVars): string {
  return text.replace(/\{(name|day|time|party|venue)\}/g, (_, k: keyof MailVars) =>
    safeVar(vars[k]),
  );
}

export type Translate = (key: string, params?: Record<string, string | number>) => string;

export interface AnswerEmail {
  subject: string;
  heading: string;
  paragraphs: string[];
  footer: string;
}

/**
 * The email for an answer: the owner's text when set, else the default, in the guest's language (`t` is the
 * `booking` translator of that language).
 */
export function answerEmail(
  kind: 'accepted' | 'declined',
  t: Translate,
  vars: MailVars,
  custom: string | null,
): AnswerEmail {
  const key = kind === 'accepted' ? 'mailAccepted' : 'mailDeclined';
  const params = Object.fromEntries(MAIL_PLACEHOLDERS.map((k) => [k, safeVar(vars[k])])) as Record<
    string,
    string
  >;
  const paragraphs = custom
    ? paragraphsOf(custom).map((p) => fill(p, vars))
    : [t(`${key}Body`, params)];
  return {
    subject: t(`${key}Subject`, params),
    heading: t(`${key}Heading`, params),
    paragraphs,
    footer: t('mailFooter', params),
  };
}
