import { useId } from 'react';
import { MARK } from './mark';

/**
 * The Quakes coin: DevQuake's own currency, a gold coin with the DevQuake mark (the Cracked Q) in its
 * middle. Used wherever a price or a balance is in Quakes (the store, the apps' costs, gifts). Decorative
 * by default (the number next to it says what it is); pass `title` when it stands alone.
 */
export function QuakeCoin({
  size = 20,
  title,
  className,
}: {
  size?: number;
  title?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const rim = `qc-rim-${uid}`;
  const face = `qc-face-${uid}`;
  const shine = `qc-shine-${uid}`;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE98A" />
          <stop offset="0.5" stopColor="#D79A12" />
          <stop offset="1" stopColor="#7A4B00" />
        </linearGradient>
        <radialGradient id={face} cx="0.34" cy="0.28" r="0.95">
          <stop offset="0" stopColor="#FFF4B8" />
          <stop offset="0.42" stopColor="#F6C93F" />
          <stop offset="1" stopColor="#C8900E" />
        </radialGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${rim})`} />
      <circle cx="32" cy="32" r="27.2" fill={`url(#${face})`} stroke="#B07A0A" strokeWidth="0.8" />
      <circle
        cx="32"
        cy="32"
        r="24"
        fill="none"
        stroke="#FFF1A8"
        strokeOpacity="0.7"
        strokeWidth="0.9"
        strokeDasharray="1.6 2.1"
      />
      <ellipse cx="25" cy="17" rx="14" ry="7" fill={`url(#${shine})`} />
      {/* The mark, in dark gold, centred. */}
      <svg x="15" y="15" width="34" height="34" viewBox={MARK.viewBox}>
        <path d={MARK.ringMain} fill="#6B4300" />
        <path d={MARK.ringPiece} fill="#6B4300" />
        <path
          d={MARK.tail}
          fill="none"
          stroke="#8A2A10"
          strokeWidth={MARK.tailWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </svg>
  );
}

/** An amount in Quakes: the coin and the number ("0" reads as "Free" where `freeLabel` is given). */
export function QuakesAmount({
  amount,
  freeLabel,
  size = 18,
  className,
}: {
  amount: number;
  freeLabel?: string;
  size?: number;
  className?: string;
}) {
  if (amount <= 0 && freeLabel) return <span className={className}>{freeLabel}</span>;
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <QuakeCoin size={size} />
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{amount}</span>
    </span>
  );
}
