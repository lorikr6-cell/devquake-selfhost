// Splitting a bill (pure, tested): the guests pay part of the order and the rest stays open. A
// part is chosen as whole lines or a quantity of a line ("2 of the 4 beers"). What was made and
// brought goes with the part in order, so the rest keeps what is still to bring.

export interface SplitLine {
  id: number;
  qty: number;
  ready: number;
  delivered: number;
}

export interface SplitChoice {
  id: number;
  qty: number;
}

export interface SplitPart {
  /** The line it comes from, and the quantity paid now (with its made and brought counts). */
  lineId: number;
  qty: number;
  ready: number;
  delivered: number;
  /** The line is taken whole (its row moves to the paid bill) rather than divided. */
  whole: boolean;
}

export type SplitPlan =
  | { ok: true; parts: SplitPart[]; everything: boolean }
  | { ok: false; error: 'splitEmpty' | 'splitBad' };

/**
 * What a split pays and what stays. `everything` is true when nothing stays (then the bill is
 * simply finalised). Quantities are whole numbers from 1 to the line's quantity; a line twice or
 * one that is not on the bill is refused.
 */
export function planSplit(lines: SplitLine[], choices: SplitChoice[]): SplitPlan {
  if (!choices.length) return { ok: false, error: 'splitEmpty' };
  const byId = new Map(lines.map((l) => [l.id, l]));
  const seen = new Set<number>();
  const parts: SplitPart[] = [];
  for (const c of choices) {
    const l = byId.get(c.id);
    if (!l || seen.has(c.id) || !Number.isInteger(c.qty) || c.qty < 1 || c.qty > l.qty)
      return { ok: false, error: 'splitBad' };
    seen.add(c.id);
    const delivered = Math.min(l.delivered, c.qty);
    const ready = Math.min(l.ready, c.qty);
    parts.push({ lineId: l.id, qty: c.qty, ready, delivered, whole: c.qty === l.qty });
  }
  const everything = parts.length === lines.length && parts.every((p) => p.whole);
  return { ok: true, parts, everything };
}

/** What is left of a divided line: its quantity, made and brought counts. */
export function remainder(line: SplitLine, part: SplitPart): SplitLine {
  return {
    id: line.id,
    qty: line.qty - part.qty,
    ready: Math.max(0, line.ready - part.ready),
    delivered: Math.max(0, line.delivered - part.delivered),
  };
}
