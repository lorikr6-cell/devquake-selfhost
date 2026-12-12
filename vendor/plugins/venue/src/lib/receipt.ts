// The printed payment note (pure, tested). It is NOT a fiscal receipt: in Hungary (NAV) and Romania (ANAF)
// the fiscal receipt comes from the venue's certified till; this note carries the data an EU invoice needs
// at least (VAT Directive art. 226b: date, a sequential number, the seller's name, address and tax number,
// what was sold, the VAT by rate and the total), so the guest can also keep it as a proof of the order.

import { netOf } from './bill';

/** What the owner tells us about the seller (Settings). Empty strings when not filled in yet. */
export interface LegalDetails {
  legalName: string;
  address: string;
  taxId: string;
  regNo: string;
  phone: string;
  /** Put before the serial number, e.g. "A-"; at most 8 characters. */
  prefix: string;
  footer: string;
}

export const NO_LEGAL: LegalDetails = {
  legalName: '',
  address: '',
  taxId: '',
  regNo: '',
  phone: '',
  prefix: '',
  footer: '',
};

/** The fields a printed note cannot go without (EU minimum): the owner must fill these in. */
export const REQUIRED_LEGAL = ['legalName', 'address', 'taxId'] as const;
export type LegalField = (typeof REQUIRED_LEGAL)[number];

export function missingLegal(l: LegalDetails): LegalField[] {
  return REQUIRED_LEGAL.filter((f) => l[f].trim() === '');
}

/** Which label the tax number gets: Hungary's adószám, Romania's CUI, else a generic VAT / tax number. */
export const taxLabelKey = (country: string): 'taxHU' | 'taxRO' | 'taxId' =>
  country === 'HU' ? 'taxHU' : country === 'RO' ? 'taxRO' : 'taxId';

/** Which label the company registration number gets (Hungary's cégjegyzékszám, Romania's J-number). */
export const regLabelKey = (country: string): 'regHU' | 'regRO' | 'regNo' =>
  country === 'HU' ? 'regHU' : country === 'RO' ? 'regRO' : 'regNo';

const clean = (v: unknown, max: number) =>
  (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').trim() : '').slice(0, max);

/** The owner's form, checked: trimmed single lines of limited length; the prefix is letters, digits and - / . only. */
export function checkLegal(raw: Record<string, unknown>): LegalDetails | null {
  const out: LegalDetails = {
    legalName: clean(raw.legalName, 160),
    address: clean(raw.address, 240),
    taxId: clean(raw.taxId, 40),
    regNo: clean(raw.regNo, 40),
    phone: clean(raw.phone, 40),
    prefix: clean(raw.prefix, 8),
    footer: clean(raw.footer, 240),
  };
  if (!/^[A-Za-z0-9\-/.]*$/.test(out.prefix)) return null;
  return out;
}

/** A serial number as printed: the venue's prefix and the counter padded to 6 digits ("A-000042"). */
export const serialOf = (prefix: string, n: number) => `${prefix}${String(n).padStart(6, '0')}`;

/** The number of a bill printed before payment: its own series, marked with a P after the venue's prefix. */
/**
 * The payment note number a search text stands for: the whole serial with the venue's prefix ("A000123" or "a-000123")
 * or just its digits ("123"); null when the text is not a number of that kind.
 */
export function serialNumberOf(prefix: string, q: string): number | null {
  let s = q
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase();
  const p = prefix.replace(/[\s-]+/g, '').toUpperCase();
  if (p && s.startsWith(p)) s = s.slice(p.length);
  if (!/^\d{1,9}$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

export const prebillOf = (prefix: string, n: number) => serialOf(`${prefix}P`, n);

export interface ReceiptLineIn {
  name: string;
  qty: number;
  priceMinor: number;
  vatRate: number;
}

export interface ReceiptLine {
  name: string;
  qty: number;
  /** One item, VAT included. */
  unitGross: number;
  /** The line (qty items), VAT included and without VAT. */
  gross: number;
  net: number;
  vatRate: number;
}

/**
 * The lines as printed: each with its price with and without VAT. The VAT summary and totals of the
 * bill (`billTotals`) are authoritative (they also include a discount); a line's net is rounded on its
 * own, so the lines' nets can differ from the summary by a minor unit.
 */
export function receiptLines(lines: ReceiptLineIn[]): ReceiptLine[] {
  return lines
    .filter((l) => l.qty > 0)
    .map((l) => {
      const gross = l.priceMinor * l.qty;
      return {
        name: l.name,
        qty: l.qty,
        unitGross: l.priceMinor,
        gross,
        net: netOf(gross, l.vatRate),
        vatRate: l.vatRate,
      };
    });
}

/** The most characters of a logo's data address we keep (about 45 KB of picture; the browser shrinks it to fit). */
export const LOGO_MAX_CHARS = 60_000;

/**
 * The logo as the browser sends it: a PNG, JPEG or WebP data address whose bytes really are that picture
 * (checked by its first bytes, never by what the sender says it is). Returns the address, or null when not valid.
 */
export function checkLogo(raw: unknown, max = LOGO_MAX_CHARS): string | null {
  if (typeof raw !== 'string' || raw.length > max) return null;
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(raw);
  if (!m) return null;
  const head = Buffer.from(m[2]!.slice(0, 24), 'base64');
  const png = head.length >= 4 && head.readUInt32BE(0) === 0x89504e47;
  const jpeg = head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const webp =
    head.length >= 12 &&
    head.subarray(0, 4).toString('latin1') === 'RIFF' &&
    head.subarray(8, 12).toString('latin1') === 'WEBP';
  const kind = m[1];
  return (kind === 'png' && png) || (kind === 'jpeg' && jpeg) || (kind === 'webp' && webp)
    ? raw
    : null;
}
