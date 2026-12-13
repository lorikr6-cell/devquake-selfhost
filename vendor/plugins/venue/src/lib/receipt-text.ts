import type { LegalDetails, ReceiptLine } from './receipt';
import { regLabelKey, taxLabelKey } from './receipt';

// The payment note as plain text for a phone's share and print sheet (pure, tested): 32 columns in a
// monospace font, the same content as the printed page (`pages/receipt.tsx`).

export const WIDTH = 32;

export interface ReceiptDoc {
  venueName: string;
  country: string;
  legal: LegalDetails;
  paid: boolean;
  /** The printed serial number (prefix and digits); null while unpaid. */
  serial: string | null;
  /** The number the bill got when it was first printed unpaid; shown on the unpaid bill and, as a reference, on the paid note. */
  prebill?: string | null;
  date: string;
  table: string | null;
  /** The bill has no table: `table` is printed on its own ("Pickup", "Delivery"). */
  noTable?: boolean;
  waiter: string | null;
  reservation: { time: string; party: number } | null;
  lines: ReceiptLine[];
  subtotal: number;
  discount: number;
  net: number;
  vat: { rate: number; net: number; vat: number }[];
  gross: number;
  tip: number;
  total: number;
  gift: { amount: number; tail: string | null } | null;
  payments: { method: 'cash' | 'card' | 'other'; amount: number }[];
  /** A refunded bill: when (already written out), and whether the card money is still to be sent. */
  refund?: { date: string; due: boolean; amount?: number } | null;
}

type Label = (key: string, values?: Record<string, string | number>) => string;

const rule = '-'.repeat(WIDTH);

/** `left` and `right` on one line, the left cut to fit (never the amount). */
export function twoColumns(left: string, right: string, width = WIDTH): string {
  const room = Math.max(1, width - right.length - 1);
  const l = left.length > room ? `${left.slice(0, room - 1)}…` : left;
  return `${l}${' '.repeat(Math.max(1, width - l.length - right.length))}${right}`;
}

/** A line of text broken at spaces to the width. */
export function wrap(text: string, width = WIDTH): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= width) line = next;
    else {
      if (line) out.push(line);
      line = word.length > width ? word.slice(0, width) : word;
    }
  }
  if (line) out.push(line);
  return out;
}

const center = (s: string) => ' '.repeat(Math.max(0, Math.floor((WIDTH - s.length) / 2))) + s;

/**
 * @param label the page language's texts (`receipt.*`)
 * @param money an amount with its currency ("2.90 EUR"); `plain` the number only
 */
export function receiptText(
  d: ReceiptDoc,
  label: Label,
  money: (m: number) => string,
  plain: (m: number) => string,
): string {
  const out: string[] = [];
  const l = d.legal;
  for (const s of wrap(l.legalName || d.venueName)) out.push(center(s));
  if (l.legalName && l.legalName !== d.venueName)
    for (const s of wrap(d.venueName)) out.push(center(s));
  for (const s of wrap(l.address)) out.push(center(s));
  // Wrapped, never cut: a tax number missing its last digits is a wrong one.
  if (l.taxId)
    for (const s of wrap(`${label(taxLabelKey(d.country))}: ${l.taxId}`)) out.push(center(s));
  if (l.regNo)
    for (const s of wrap(`${label(regLabelKey(d.country))}: ${l.regNo}`)) out.push(center(s));
  if (l.phone) out.push(center(l.phone));
  out.push(rule, center((d.paid ? label('titlePaid') : label('titleOpen')).toUpperCase()));
  if (d.paid && d.serial) out.push(center(`${label('serial')}: ${d.serial}`));
  if (d.prebill) out.push(center(`${label('prebill')}: ${d.prebill}`));
  out.push(center(`${label('date')}: ${d.date}`), rule);
  if (d.table) out.push(d.noTable ? d.table : `${label('table')}: ${d.table}`);
  if (d.waiter) out.push(`${label('waiter')}: ${d.waiter}`);
  if (d.reservation)
    out.push(label('reservation', { time: d.reservation.time, party: d.reservation.party }));
  if (d.table || d.waiter || d.reservation) out.push(rule);
  for (const x of d.lines) {
    out.push(twoColumns(x.name, money(x.gross)));
    out.push(
      twoColumns(
        ` ${x.qty} x ${plain(x.unitGross)}`,
        `${label('net')} ${plain(x.net)} ${label('vat')} ${x.vatRate / 100}%`,
      ),
    );
  }
  out.push(rule);
  if (d.discount > 0) {
    out.push(twoColumns(label('subtotal'), money(d.subtotal)));
    out.push(twoColumns(label('discount'), `-${money(d.discount)}`));
  }
  out.push(twoColumns(label('netTotal'), money(d.net)));
  for (const v of d.vat)
    out.push(
      twoColumns(`${label('vat')} ${v.rate / 100}% (${label('on')} ${plain(v.net)})`, money(v.vat)),
    );
  out.push(twoColumns(label('grossTotal'), money(d.gross)));
  if (d.tip > 0) out.push(twoColumns(label('tip'), money(d.tip)));
  out.push(rule, twoColumns(label('grand'), money(d.total)), rule);
  if (d.paid) {
    if (d.gift)
      out.push(
        twoColumns(
          `${label('giftCard')}${d.gift.tail ? ` …${d.gift.tail}` : ''}`,
          money(d.gift.amount),
        ),
      );
    for (const p of d.payments) out.push(twoColumns(label(p.method), money(p.amount)));
  }
  if (d.refund) {
    out.push(rule, center(label('refunded').toUpperCase()));
    for (const s of wrap(label('refundedOn', { date: d.refund.date }))) out.push(center(s));
    out.push(twoColumns(label('refunded'), `-${money(d.refund.amount || d.total)}`));
    if (d.refund.due) for (const s of wrap(label('refundDue'))) out.push(center(s));
    out.push(rule);
  }
  out.push('');
  for (const s of wrap(label('notFiscal'))) out.push(center(s));
  if (l.footer) for (const s of wrap(l.footer)) out.push(center(s));
  out.push(center(label('thanks')));
  return out.join('\n');
}
