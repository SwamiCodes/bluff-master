export interface CardCountBadgeProps {
  count: number;
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Displays public card counts (opponent hands, center pile, retired count)
 * using tabular numerals and a neutral vector card-back glyph.
 */
export function CardCountBadge({
  count,
  label,
  compact = false,
  className = '',
}: CardCountBadgeProps) {
  const unit = count === 1 ? 'card' : 'cards';
  return (
    <span
      aria-label={label ? `${label}: ${count} ${unit}` : `${count} ${unit}`}
      className={[
        'inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-arena-bg/80 tabular-nums',
        compact ? 'px-1.5 py-0.5 text-[11px] font-medium' : 'px-2.5 py-1 text-xs font-semibold',
        'text-text-primary',
        className,
      ].join(' ')}
    >
      <svg
        viewBox="0 0 14 18"
        className={compact ? 'h-3 w-2.5 shrink-0' : 'h-3.5 w-3 shrink-0'}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="12"
          height="16"
          rx="2"
          fill="var(--felt-base)"
          stroke="var(--gold)"
          strokeWidth="1.2"
        />
        <rect
          x="3.2"
          y="3.2"
          width="7.6"
          height="11.6"
          rx="1"
          fill="none"
          stroke="var(--gold)"
          strokeOpacity="0.6"
          strokeWidth="0.8"
        />
      </svg>
      <span>
        {label ? `${label}: ` : ''}
        {count}
        {!compact ? ` ${unit}` : ''}
      </span>
    </span>
  );
}
