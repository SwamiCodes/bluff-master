import { useId } from 'react';
import { SUIT_PATHS } from './suitPaths';

export interface CardBackSvgProps {
  className?: string;
}

/**
 * Free Arena branded card back (CARD-DESIGN.md §7).
 * 180-degree rotationally symmetric, emerald interior (#164B35),
 * warm ivory outer border (#FFFDF3), fine gold geometric lattice (#D6B77B),
 * and centered symmetric emblem. Receives NO face data.
 */
export function CardBackSvg({ className = 'block h-full w-full' }: CardBackSvgProps) {
  const patternId = useId();

  return (
    <svg viewBox="0 0 150 210" className={className} aria-hidden="true" data-card-back="free-arena-v1">
      <defs>
        <pattern
          id={patternId}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect
            x="0"
            y="0"
            width="14"
            height="14"
            fill="none"
            stroke="#D6B77B"
            strokeWidth="0.65"
            strokeOpacity="0.28"
          />
          <circle cx="7" cy="7" r="1.05" fill="#D6B77B" fillOpacity="0.32" />
        </pattern>
      </defs>

      {/* Warm ivory outer border */}
      <rect
        x="0.75"
        y="0.75"
        width="148.5"
        height="208.5"
        rx="7"
        ry="7"
        fill="#FFFDF3"
        stroke="#B4B5AC"
        strokeWidth="1.1"
      />

      {/* Emerald interior field */}
      <rect x="8" y="8" width="134" height="194" rx="4.5" fill="#164B35" />

      {/* Subtle gold diamond lattice */}
      <rect x="13" y="13" width="124" height="184" rx="3" fill={`url(#${patternId})`} />

      {/* Double gold ornamental frame */}
      <rect
        x="12.5"
        y="12.5"
        width="125"
        height="185"
        rx="3.2"
        fill="none"
        stroke="#D6B77B"
        strokeWidth="1.4"
      />
      <rect
        x="16.5"
        y="16.5"
        width="117"
        height="177"
        rx="2"
        fill="none"
        stroke="#D6B77B"
        strokeWidth="0.7"
        strokeOpacity="0.8"
      />

      {/* Four symmetrical corner diamond flourishes */}
      {[
        [24, 24],
        [126, 24],
        [24, 186],
        [126, 186],
      ].map(([cx, cy], idx) => (
        <g key={idx} transform={`translate(${cx}, ${cy})`}>
          <polygon points="0,-5 5,0 0,5 -5,0" fill="#D6B77B" fillOpacity="0.88" />
          <polygon points="0,-2.2 2.2,0 0,2.2 -2.2,0" fill="#164B35" />
        </g>
      ))}

      {/* Central 180-degree symmetrical emerald & gold medallion */}
      <g transform="translate(75, 105)">
        <polygon
          points="0,-42 30,0 0,42 -30,0"
          fill="#113B29"
          stroke="#D6B77B"
          strokeWidth="1.5"
        />
        <polygon
          points="0,-35 24,0 0,35 -24,0"
          fill="none"
          stroke="#D6B77B"
          strokeWidth="0.8"
          strokeOpacity="0.75"
        />
        {/* Mirrored twin spade emblem for true 180° rotational symmetry */}
        <g transform="translate(0, -13) scale(0.88) translate(-12, -12)">
          <path d={SUIT_PATHS.spades} fill="#D6B77B" />
        </g>
        <g transform="rotate(180) translate(0, -13) scale(0.88) translate(-12, -12)">
          <path d={SUIT_PATHS.spades} fill="#D6B77B" />
        </g>
        <circle cx="0" cy="0" r="3.4" fill="#FFFDF3" stroke="#D6B77B" strokeWidth="1" />
      </g>
    </svg>
  );
}
