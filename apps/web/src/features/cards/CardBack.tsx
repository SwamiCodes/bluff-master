import type { CSSProperties } from 'react';
import { CardBackSvg } from './CardBackSvg';

export interface CardBackProps {
  width?: number;
  label?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * Privacy-safe card back component (CARD-DESIGN.md §13).
 * Intentionally accepts NO face/rank/suit props so hidden cards can never leak into DOM.
 */
export function CardBack({
  width = 80,
  label = 'Face-down playing card',
  style,
  className = '',
}: CardBackProps) {
  const height = Math.round((width * 7) / 5);
  return (
    <div
      role="img"
      aria-label={label}
      style={{ width: `${width}px`, height: `${height}px`, ...style }}
      className={`relative block shrink-0 select-none rounded-[5%] shadow-[0_2px_6px_rgba(0,0,0,0.34)] ${className}`}
    >
      <CardBackSvg />
    </div>
  );
}
