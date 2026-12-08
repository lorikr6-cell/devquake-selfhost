'use client';

import { useState, type ReactNode } from 'react';
import { cn } from './cn';

/** Puts `text` on the clipboard (a hidden textarea where the clipboard API is not allowed). */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

const ICON = {
  viewBox: '0 0 16 16',
  width: 15,
  height: 15,
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

/**
 * The copy icon of a code container: a small icon button for its top-right corner (the same one Claude shows),
 * which turns into a check mark for two seconds. `label` and `copiedLabel` are the (translated) tooltip and
 * screen-reader texts, so no catalog is needed here.
 */
export function CopyIconButton({
  text,
  label,
  copiedLabel,
  className,
  onCopied,
}: {
  text: string;
  label: string;
  copiedLabel: string;
  className?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      onClick={async () => {
        if (!(await writeClipboard(text))) return;
        setCopied(true);
        onCopied?.();
        setTimeout(() => setCopied(false), 2000);
      }}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-md text-ink/60 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-quake disabled:opacity-40 dark:text-paper/70 dark:hover:bg-paper/15 dark:hover:text-paper',
        className,
      )}
    >
      <span aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ''}
      </span>
      {copied ? (
        <svg {...ICON} strokeWidth="1.8">
          <path d="M3 8.5l3.2 3.2L13 4.8" />
        </svg>
      ) : (
        <svg {...ICON} strokeWidth="1.4">
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
          <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
        </svg>
      )}
    </button>
  );
}

/** A container for code or a command with the copy icon in its top-right corner. */
export function CodeCopyBox({
  text,
  label,
  copiedLabel,
  className,
  onCopied,
  children,
}: {
  text: string;
  label: string;
  copiedLabel: string;
  className?: string;
  onCopied?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={cn('relative', className)}>
      {children}
      <CopyIconButton
        text={text}
        label={label}
        copiedLabel={copiedLabel}
        onCopied={onCopied}
        className="absolute top-1.5 right-1.5"
      />
    </div>
  );
}
