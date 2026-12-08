// Hygiene (HACCP) logs: the rules (pure, tested). Temperatures are whole tenths of a degree
// Celsius, never floats.

export const POINT_KINDS = ['fridge', 'freezer', 'hot', 'cleaning'] as const;
export type PointKind = (typeof POINT_KINDS)[number];
export const TEMP_KINDS = ['fridge', 'freezer', 'hot'] as const;
export type TempKind = (typeof TEMP_KINDS)[number];
export type CheckKind = PointKind | 'delivery';

/** The usual allowed range per kind, in tenths of °C (fridge 0 to 5, freezer ≤ −18, hot ≥ 63). */
export const DEFAULT_LIMITS: Record<TempKind, { min: number; max: number }> = {
  fridge: { min: 0, max: 50 },
  freezer: { min: -300, max: -180 },
  hot: { min: 630, max: 1000 },
};

export const TEMP_MIN = -600;
export const TEMP_MAX = 1500;
/** A temperature point is checked this many times a day; a cleaning task once. */
export const CHECKS_PER_DAY = 2;
export const NAME_MAX = 60;
export const SUPPLIER_MAX = 80;
export const NOTE_MAX = 200;
/** Checks are kept this long (the law's period differs by country; the owner prints before). */
export const KEEP_DAYS = 730;

export const isTemp = (kind: string): kind is TempKind =>
  (TEMP_KINDS as readonly string[]).includes(kind);

/** "4", "4.5", "4,5 °C", "-18" to tenths (45); null when it is not a temperature in range. */
export function parseTemp(raw: unknown): number | null {
  const s = String(raw ?? '')
    .replace(/°\s*c?/i, '')
    .trim()
    .replace(',', '.');
  if (!/^-?\d{1,4}(\.\d)?$/.test(s)) return null;
  const tenths = Math.round(Number(s) * 10);
  return tenths >= TEMP_MIN && tenths <= TEMP_MAX ? tenths : null;
}

/** Tenths back to text ("4.5", "-18"). */
export const formatTemp = (tenths: number) =>
  Number.isInteger(tenths / 10) ? String(tenths / 10) : (tenths / 10).toFixed(1);

export const inRange = (tenths: number, limits: { min: number; max: number }) =>
  tenths >= limits.min && tenths <= limits.max;

/** A point's limits from the owner's form (tenths); the kind's usual ones when left empty. */
export function checkLimits(
  kind: TempKind,
  raw: { min?: unknown; max?: unknown },
): { min: number; max: number } | null {
  const empty = (v: unknown) => v === undefined || v === null || v === '';
  if (empty(raw.min) && empty(raw.max)) return DEFAULT_LIMITS[kind];
  const min = parseTemp(raw.min);
  const max = parseTemp(raw.max);
  return min !== null && max !== null && min <= max ? { min, max } : null;
}

export type RecordError = 'haccpValue' | 'haccpAction' | 'haccpSupplier' | 'haccpNote';
export interface Recorded {
  valueTenths: number | null;
  ok: boolean;
  note: string | null;
  /** The supplier's name for a delivery. */
  name: string | null;
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/**
 * What staff enter for one check. A temperature must be given and is "in order" when inside the
 * point's limits; out of range it needs a corrective action in the note. A cleaning task is
 * done. A delivery names the supplier, may have a temperature, and is accepted or refused (a
 * refusal needs a reason).
 */
export function checkRecord(
  point: { kind: PointKind; min: number | null; max: number | null } | null,
  raw: { value?: unknown; accepted?: unknown; note?: unknown; supplier?: unknown },
): { ok: true; value: Recorded } | { ok: false; error: RecordError } {
  const note = clean(raw.note, NOTE_MAX);
  if (point === null) {
    const name = clean(raw.supplier, SUPPLIER_MAX);
    if (!name) return { ok: false, error: 'haccpSupplier' };
    const has = raw.value !== undefined && raw.value !== null && raw.value !== '';
    const valueTenths = has ? parseTemp(raw.value) : null;
    if (has && valueTenths === null) return { ok: false, error: 'haccpValue' };
    const accepted = raw.accepted !== false;
    if (!accepted && note.length < 3) return { ok: false, error: 'haccpNote' };
    return { ok: true, value: { valueTenths, ok: accepted, note: note || null, name } };
  }
  if (!isTemp(point.kind))
    return { ok: true, value: { valueTenths: null, ok: true, note: note || null, name: null } };
  const valueTenths = parseTemp(raw.value);
  if (valueTenths === null) return { ok: false, error: 'haccpValue' };
  const limits = {
    min: point.min ?? DEFAULT_LIMITS[point.kind].min,
    max: point.max ?? DEFAULT_LIMITS[point.kind].max,
  };
  const ok = inRange(valueTenths, limits);
  if (!ok && note.length < 3) return { ok: false, error: 'haccpAction' };
  return { ok: true, value: { valueTenths, ok, note: note || null, name: null } };
}

export interface PointStatus {
  pointId: number;
  done: number;
  due: number;
  /** The newest check today was out of range. */
  alert: boolean;
}

/** Per point: how many checks today and how many are due (2 for temperatures, 1 for cleaning). */
export function todayStatus(
  points: { id: number; kind: PointKind }[],
  checks: { pointId: number | null; ok: boolean; at: string }[],
): PointStatus[] {
  return points.map((p) => {
    const mine = checks.filter((c) => c.pointId === p.id).sort((a, b) => a.at.localeCompare(b.at));
    return {
      pointId: p.id,
      done: mine.length,
      due: isTemp(p.kind) ? CHECKS_PER_DAY : 1,
      alert: mine.length > 0 && !mine[mine.length - 1]!.ok,
    };
  });
}
