// The short number of a takeaway order (0.123.0), shown to the guest and to the staff. It is worked out from the
// order's random code, so nothing new is stored, and it cannot be guessed from another order's number. Server only.

import { createHash } from 'node:crypto';

/** Six digits. */
export function orderNumber(code: string): string {
  const n = createHash('sha256').update(code).digest().readUInt32BE(0) % 1_000_000;
  return String(n).padStart(6, '0');
}
