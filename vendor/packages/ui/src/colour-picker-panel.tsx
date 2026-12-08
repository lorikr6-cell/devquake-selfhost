'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useT } from './i18n-react';
import { hexToHsv, hsvToHex, plainColour } from './pinned-colours';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/**
 * The advanced colour picker: a saturation/brightness square, a hue bar and a hex field. Every
 * change is reported at once as lower-case `#rrggbb`. Keyboard: arrows move the square's cursor or
 * the hue (Shift = faster). Used for the palette's blocks and for single colour fields.
 */
export function ColourPickerPanel({
  value,
  onChange,
  onReset,
  onDone,
  bare,
}: {
  value: string;
  onChange: (hex: string) => void;
  /** When given, a button puts the colour back to its original. */
  onReset?: () => void;
  onDone?: () => void;
  /** Without its own frame (inside another box). */
  bare?: boolean;
}) {
  const t = useT('common.colourPicker');
  const start = plainColour(value) ?? '#141414';
  const [hsv, setHsv] = useState(() => hexToHsv(start));
  const [hex, setHex] = useState(start.toLowerCase());
  const square = useRef<HTMLDivElement>(null);
  const hueBar = useRef<HTMLDivElement>(null);

  function commit(next: { h: number; s: number; v: number }) {
    setHsv(next);
    const out = hsvToHex(next.h, next.s, next.v).toLowerCase();
    setHex(out);
    onChange(out);
  }
  const fromSquare = (e: PointerEvent<HTMLDivElement>) => {
    const box = square.current!.getBoundingClientRect();
    commit({
      h: hsv.h,
      s: clamp((e.clientX - box.left) / box.width),
      v: clamp(1 - (e.clientY - box.top) / box.height),
    });
  };
  const fromHue = (e: PointerEvent<HTMLDivElement>) => {
    const box = hueBar.current!.getBoundingClientRect();
    commit({ ...hsv, h: clamp((e.clientX - box.left) / box.width) * 359.9 });
  };
  const drag = (handler: (e: PointerEvent<HTMLDivElement>) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      handler(e);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) handler(e);
    },
  });
  function squareKeys(e: KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    commit({ h: hsv.h, s: clamp(hsv.s + move[0]), v: clamp(hsv.v + move[1]) });
  }
  function hueKeys(e: KeyboardEvent) {
    const step = e.shiftKey ? 20 : 3;
    const delta =
      e.key === 'ArrowLeft' || e.key === 'ArrowDown'
        ? -step
        : e.key === 'ArrowRight' || e.key === 'ArrowUp'
          ? step
          : 0;
    if (!delta) return;
    e.preventDefault();
    commit({ ...hsv, h: (hsv.h + delta + 360) % 360 });
  }

  const pure = hsvToHex(hsv.h, 1, 1);
  const current = hsvToHex(hsv.h, hsv.s, hsv.v).toLowerCase();
  return (
    <div
      role="group"
      aria-label={t('title')}
      className={
        bare
          ? 'space-y-2'
          : 'w-60 space-y-2 rounded-md border border-ink/20 bg-paper p-3 shadow-lg dark:border-paper/20 dark:bg-ink'
      }
    >
      <div
        ref={square}
        role="slider"
        tabIndex={0}
        aria-label={t('shade')}
        aria-valuetext={`${Math.round(hsv.s * 100)}%, ${Math.round(hsv.v * 100)}%`}
        aria-valuenow={Math.round(hsv.s * 100)}
        onKeyDown={squareKeys}
        {...drag(fromSquare)}
        className="relative h-32 w-full cursor-crosshair touch-none rounded-md focus-visible:ring-2 focus-visible:ring-quake focus-visible:outline-none"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})`,
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: current }}
        />
      </div>
      <div
        ref={hueBar}
        role="slider"
        tabIndex={0}
        aria-label={t('hue')}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        onKeyDown={hueKeys}
        {...drag(fromHue)}
        className="relative h-4 w-full cursor-pointer touch-none rounded-full focus-visible:ring-2 focus-visible:ring-quake focus-visible:outline-none"
        style={{ background: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{ left: `${(hsv.h / 360) * 100}%`, background: pure }}
        />
      </div>
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-7 shrink-0 rounded-md ring-1 ring-ink/20 dark:ring-paper/30"
          style={{ background: current }}
        />
        <label className="flex flex-1 items-center gap-2 text-xs">
          <span>{t('hex')}</span>
          <input
            value={hex}
            maxLength={7}
            spellCheck={false}
            onChange={(e) => {
              const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
              setHex(next);
              if (/^#[0-9a-fA-F]{6}$/.test(next)) {
                setHsv(hexToHsv(next));
                onChange(next.toLowerCase());
              }
            }}
            aria-invalid={!/^#[0-9a-fA-F]{6}$/.test(hex)}
            className="w-full min-w-0 rounded-md border border-ink/20 bg-white px-2 py-1 font-mono text-xs text-ink aria-invalid:border-red-500 dark:border-paper/20 dark:bg-paper/5 dark:text-paper"
          />
        </label>
      </div>
      {onReset || onDone ? (
        <div className="flex justify-between gap-2 text-xs">
          {onReset ? (
            <button type="button" onClick={onReset} className="underline">
              {t('reset')}
            </button>
          ) : (
            <span />
          )}
          {onDone ? (
            <button
              type="button"
              onClick={onDone}
              className="rounded border border-ink/30 px-2 py-0.5 font-medium"
            >
              {t('done')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
