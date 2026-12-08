'use client';

import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { cn } from './cn';
import { ColourPickerPanel } from './colour-picker-panel';
import { COLOUR_DRAG_TYPE, PALETTE, plainColour, withPinned } from './pinned-colours';
import { usePinned } from './pinned-store';

/** Makes a swatch something that can be dragged onto a colour block or a colour field. */
export const dragColour = (c: string) => ({
  draggable: true,
  onDragStart: (e: DragEvent) => {
    e.dataTransfer.setData(COLOUR_DRAG_TYPE, c);
    e.dataTransfer.setData('text/plain', c);
    e.dataTransfer.effectAllowed = 'copy';
  },
});

/** The colour dropped on something, or null (a drop of anything else). */
export const droppedColour = (e: DragEvent): string | null =>
  plainColour(e.dataTransfer.getData(COLOUR_DRAG_TYPE));

/** A floating box under what opened it; closes on Escape or a click outside. */
export function Popover({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);
  return (
    <div ref={box} className="absolute top-full left-0 z-50 mt-1">
      {children}
    </div>
  );
}

/**
 * A colour field for every form and editor: a swatch that opens the advanced picker and the
 * colour blocks (the member's own, kept on this device). Right-click a block to change it, drag a
 * colour onto a block to keep it there, drop a colour on the swatch to choose it. Reports
 * lower-case `#rrggbb`; with `name` it also submits the colour with its form.
 */
export function ColourInput({
  value,
  onChange,
  id,
  name,
  label,
  className,
}: {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
  name?: string;
  /** What the swatch button is called for screen readers. */
  label?: string;
  /** The swatch's size and border (default 40 × 28 px). */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  // The block being changed (null: the field's own colour).
  const [editing, setEditing] = useState<number | null>(null);
  const { pinned, pin, unpin } = usePinned(PALETTE.length);
  const shown = withPinned(PALETTE, pinned);
  const base = plainColour(value) ?? '#000000';
  const target = editing === null ? base : shown[editing]!;
  const close = () => {
    setOpen(false);
    setEditing(null);
  };
  return (
    <span className="relative inline-block">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        id={id}
        type="button"
        aria-label={label ? `${label}: ${base}` : base}
        title={base}
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(COLOUR_DRAG_TYPE)) e.preventDefault();
        }}
        onDrop={(e) => {
          const c = droppedColour(e);
          if (c) {
            e.preventDefault();
            onChange(c);
          }
        }}
        {...dragColour(base)}
        style={{ background: base }}
        className={cn(
          'cursor-pointer rounded border border-ink/30 dark:border-paper/30',
          className ?? 'h-7 w-10',
        )}
      />
      {open ? (
        <Popover onClose={close}>
          <div className="w-60 space-y-2 rounded-md border border-ink/20 bg-paper p-3 shadow-lg dark:border-paper/20 dark:bg-ink">
            <div className="flex flex-wrap gap-1.5">
              {shown.map((c, i) => (
                <span key={i} className="relative inline-flex">
                  <button
                    type="button"
                    aria-label={c}
                    title={c}
                    aria-pressed={editing === null && base === c}
                    onClick={() => {
                      setEditing(null);
                      onChange(c);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setEditing(i);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                        e.preventDefault();
                        setEditing(i);
                      }
                    }}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes(COLOUR_DRAG_TYPE)) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      const dropped = droppedColour(e);
                      if (!dropped) return;
                      e.preventDefault();
                      pin(i, dropped);
                      onChange(dropped);
                    }}
                    {...dragColour(c)}
                    style={{ background: c }}
                    className={cn(
                      'h-6 w-6 rounded-full border transition focus-visible:outline-2 focus-visible:outline-quake',
                      editing === i || (editing === null && base === c)
                        ? 'border-quake ring-2 ring-quake'
                        : 'border-ink/30 hover:scale-110',
                    )}
                  />
                  {i in pinned ? (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -top-0.5 -right-0.5 size-2 rounded-full border border-white bg-quake"
                    />
                  ) : null}
                </span>
              ))}
            </div>
            <ColourPickerPanel
              key={`${editing}-${editing === null ? '' : target}`}
              bare
              value={target}
              onChange={(next) => {
                if (editing !== null) pin(editing, next);
                onChange(next);
              }}
              onReset={
                editing !== null && editing in pinned
                  ? () => {
                      unpin(editing);
                      onChange(PALETTE[editing]!);
                      setEditing(null);
                    }
                  : undefined
              }
              onDone={close}
            />
          </div>
        </Popover>
      ) : null}
    </span>
  );
}
