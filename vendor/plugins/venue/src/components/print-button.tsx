'use client';

import { Link } from '@devquake/ui';

/** A printer, drawn here so nothing is downloaded. */
function PrinterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 9V3h10v6" />
      <rect x="4" y="9" width="16" height="8" rx="2" />
      <path d="M7 14h10v7H7z" />
    </svg>
  );
}

const plain =
  'inline-flex size-10 items-center justify-center rounded-md border border-ink/20 bg-white hover:bg-ink/5 dark:border-paper/20 dark:bg-zinc-900 dark:hover:bg-paper/10';
const filled = 'inline-flex size-10 items-center justify-center rounded-md bg-quake text-white';

/**
 * Offers printing as the printer icon alone; the label is its tooltip (and its accessible name).
 * Without `href` it opens the browser's print dialog; with one it is a link to a print view.
 */
export function PrintButton({
  label,
  href,
  primary = false,
}: {
  label: string;
  href?: string;
  primary?: boolean;
}) {
  const className = primary ? filled : plain;
  if (href)
    return (
      <Link href={href} className={className} title={label} aria-label={label}>
        <PrinterIcon />
      </Link>
    );
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={className}
      title={label}
      aria-label={label}
    >
      <PrinterIcon />
    </button>
  );
}
