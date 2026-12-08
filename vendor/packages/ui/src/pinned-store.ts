'use client';

import { useCallback, useEffect, useState } from 'react';
import { PINNED_KEY, parsePinned, pinColour, unpinColour, type Pinned } from './pinned-colours';

const EVENT = 'dq-aq-pinned-changed';

/** The colour blocks a member replaced, kept on this device and shared by every palette on the page. */
export function usePinned(slots: number): {
  pinned: Pinned;
  pin: (index: number, colour: string) => void;
  unpin: (index: number) => void;
} {
  const [pinned, setPinned] = useState<Pinned>({});
  useEffect(() => {
    const read = () => {
      try {
        setPinned(parsePinned(localStorage.getItem(PINNED_KEY), slots));
      } catch {
        setPinned({});
      }
    };
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener('storage', read);
    };
  }, [slots]);
  const save = useCallback((next: Pinned) => {
    try {
      localStorage.setItem(PINNED_KEY, JSON.stringify(next));
    } catch {
      /* private mode: the change lasts until the page closes */
    }
    setPinned(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const pin = useCallback(
    (index: number, colour: string) => save(pinColour(readNow(slots), index, colour, slots)),
    [save, slots],
  );
  const unpin = useCallback(
    (index: number) => save(unpinColour(readNow(slots), index)),
    [save, slots],
  );
  return { pinned, pin, unpin };
}

function readNow(slots: number): Pinned {
  try {
    return parsePinned(localStorage.getItem(PINNED_KEY), slots);
  } catch {
    return {};
  }
}
