// A refund takes a sale off the day it is made, and lists the bill's lines with the voided ones (`bill_voids`, kept
// 400 days). This mark in front of the reason tells the two apart; the owner apps show it as it is.

export const REFUND_MARK = '↩️ ';

export const isRefundLine = (reason: string) => reason.startsWith(REFUND_MARK.trim());

/** The listed lines split into what was voided and what was refunded. */
export function splitVoids<T extends { reason: string; amount: number }>(lines: T[]) {
  const voids = lines.filter((v) => !isRefundLine(v.reason));
  const refunds = lines
    .filter((v) => isRefundLine(v.reason))
    .map((v) => ({ ...v, reason: v.reason.slice(REFUND_MARK.trim().length).trim() }));
  const total = (list: { amount: number }[]) => list.reduce((a, v) => a + v.amount, 0);
  return { voids, refunds, voided: total(voids), refunded: total(refunds) };
}
