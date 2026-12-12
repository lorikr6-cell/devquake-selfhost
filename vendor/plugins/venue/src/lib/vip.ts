// VIP venues (ADR 0119): a venue that supports DevQuake with a share of its sales gets the Support page, where it
// sends issues and requests. The DevQuake owner marks the venue by hand in the admin setting `vipVenues` (slugs
// separated by commas, spaces or new lines) after seeing its payment in /admin-cp/donations. Pure and tested.

export const VIP_LIST_MAX = 1000;
export const SUBJECT_MAX = 120;

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

/** The slugs in the setting; anything that is not a slug is ignored. */
export function vipSlugs(raw: string | null | undefined): Set<string> {
  const out = new Set<string>();
  for (const part of (raw ?? '').slice(0, VIP_LIST_MAX).split(/[\s,;]+/)) {
    const slug = part.trim().toLowerCase();
    if (SLUG.test(slug)) out.add(slug);
  }
  return out;
}

export const isVip = (raw: string | null | undefined, slug: string): boolean =>
  vipSlugs(raw).has(slug.toLowerCase());

/** "[VIP] <venue>: <subject>", cut to the feedback system's 120 characters (the subject is cut, never the prefix). */
export function vipSubject(venueName: string, subject: string): string {
  const prefix = `[VIP] ${venueName.replace(/\s+/g, ' ').trim().slice(0, 40)}: `;
  return `${prefix}${subject.replace(/\s+/g, ' ').trim()}`.slice(0, SUBJECT_MAX).trim();
}
