'use client';

import { useEffect } from 'react';

/**
 * Opens the browser's print dialog once, when the note has its pictures. Used when the table's screen opens a
 * note by itself because the guests paid online; `print=1` leaves the address, so a reload does not print again.
 */
export function AutoPrint() {
  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.receipt-sheet img'));
    void Promise.all(images.map((i) => i.decode().catch(() => undefined))).then(() => {
      if (stopped) return;
      // A moment for ReceiptPaper to set the paper's height.
      timer = window.setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete('print');
        window.history.replaceState(window.history.state, '', url);
        window.print();
      }, 400);
    });
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}
