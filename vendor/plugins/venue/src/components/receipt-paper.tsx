'use client';

import { useEffect, useState } from 'react';

/**
 * Sets the printed paper to 80 mm wide and exactly as tall as the payment note (Chrome ignores `auto` as a
 * page height, so the height is measured here and written into @page). Renders nothing visible.
 */
export function ReceiptPaper() {
  const [mm, setMm] = useState<number | null>(null);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.receipt-sheet');
    if (!el) return;
    const measure = () => setMm(Math.ceil((el.offsetHeight * 25.4) / 96) + 6);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return mm ? <style>{`@page { size: 80mm ${mm}mm; margin: 0; }`}</style> : null;
}
