// What a takeaway order's lines come to on its bill (0.123.0). Pure: the staff's board uses it too.

import { billTotals } from './bill';
import type { KeptLine } from './takeaway';

/** The lines' total with the stamp card reward taken off, rounded as the bill rounds it. */
export function discountedTotal(lines: KeptLine[], discountBp = 0, qty?: number[]): number {
  return billTotals(
    lines.map((l, i) => ({
      priceMinor: l.priceMinor,
      vatRate: l.vatRate ?? 0,
      qty: qty ? (qty[i] ?? 0) : l.qty,
      delivered: 0,
    })),
    { tipMode: 'off', tipPercents: [], tipFixedMinor: 0 },
    { percent: null, fixed: false },
    { percent: discountBp || null, fixedMinor: 0 },
  ).gross;
}
