import type { Venue } from './data';
import { billTotals } from './bill';
import { nextCourse } from './courses';
import type { Bill } from './floor';

/** A bill as the floor and the guests see it: its lines and totals (never other bills). */
export function billView(bill: Bill, venue: Venue) {
  return {
    id: bill.id,
    code: bill.code,
    status: bill.status,
    tableName: bill.tableName,
    openedBy: bill.openedBy,
    waiterName: bill.waiterName,
    openedAt: bill.openedAt.toISOString(),
    finalizedAt: bill.finalizedAt?.toISOString() ?? null,
    finalizedBy: bill.finalizedBy,
    payment: bill.payment,
    /** What was paid in each method (null on bills paid before migration 0029). */
    paid: bill.pay,
    tip: bill.tip,
    discount: bill.discount,
    discountedBy: bill.discountedBy,
    /** Courses: whether the venue uses them, how far the waiter has sent, and the next one to send. */
    courses: {
      on: venue.coursesOn,
      fired: bill.coursesFired,
      next: venue.coursesOn ? nextCourse(bill.lines, bill.coursesFired) : null,
    },
    lines: bill.lines.map((l) => ({
      id: l.id,
      name: l.name,
      priceMinor: l.priceMinor,
      vatRate: l.vatRate,
      station: l.station,
      qty: l.qty,
      ready: l.ready,
      delivered: l.delivered,
      note: l.note,
      addedBy: l.addedBy,
      course: l.course,
    })),
    totals: billTotals(bill.lines, venue.tips, bill.tip, bill.discount),
  };
}

export type BillView = ReturnType<typeof billView>;
