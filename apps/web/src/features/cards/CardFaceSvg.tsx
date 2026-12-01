import { memo } from 'react';
import type { Rank, Suit } from '@free-arena/contracts';
import { CourtArtwork } from './CourtArtwork';
import { NUMBER_PIP_LAYOUTS } from './pipLayouts';
import { RankGlyphGroup } from './RankGlyphSvg';
import type { TypographyStudyId } from './rankGlyphs';
import { SuitIconGroup } from './SuitSymbol';
import { SUIT_COLORS } from './suitPaths';

export interface CardFaceSvgProps {
  rank: Rank;
  suit: Suit;
  study?: TypographyStudyId;
  className?: string;
}

function AceCenterArt({ suit }: { suit: Suit }) {
  if (suit === 'spades') {
    return (
      <g data-ace-artwork="spades">
        {/* Restrained original filigree medallion around central Ace of Spades */}
        <circle
          cx="75"
          cy="105"
          r="34"
          fill="none"
          stroke="#111111"
          strokeWidth="0.9"
          strokeOpacity="0.22"
          strokeDasharray="2 2.5"
        />
        <circle
          cx="75"
          cy="105"
          r="29"
          fill="none"
          stroke="#111111"
          strokeWidth="0.7"
          strokeOpacity="0.18"
        />
        <SuitIconGroup suit="spades" x={75} y={104} size={58} />
        {/* Inner ivory diamond engraving inside the spade body */}
        <polygon
          points="75,92 81,103 75,112 69,103"
          fill="#FFFDF3"
          stroke="#111111"
          strokeWidth="0.8"
        />
        <polygon points="75,96 78.2,103 75,108.5 71.8,103" fill="#111111" />
      </g>
    );
  }

  return (
    <g data-ace-artwork={suit}>
      <SuitIconGroup suit={suit} x={75} y={105} size={54} />
    </g>
  );
}

/**
 * Original 5:7 (0 0 150 210) jumbo-index playing card face SVG.
 * Uses pure SVG path rank glyphs (zero system font dependence),
 * conventional pip layouts, and traditional double-ended court illustrations.
 */
export const CardFaceSvg = memo(function CardFaceSvg({
  rank,
  suit,
  study = 'optionA',
  className = 'block h-full w-full',
}: CardFaceSvgProps) {
  const ink = SUIT_COLORS[suit];
  const isCourt = rank === 'K' || rank === 'Q' || rank === 'J';
  const isAce = rank === 'A';
  const pipConfig = !isCourt && !isAce ? NUMBER_PIP_LAYOUTS[rank] : null;

  return (
    <svg
      viewBox="0 0 150 210"
      className={className}
      aria-hidden="true"
      data-card-face={`${rank}-${suit}`}
      data-typography-study={study}
    >
      {/* Warm ivory card body & subtle edge */}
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

      {/* Top-left jumbo index (rank + suit directly underneath) */}
      <g data-corner-index="top-left">
        <RankGlyphGroup rank={rank} study={study} color={ink} x={8} y={10} width={23} height={33} />
        <SuitIconGroup suit={suit} x={19.5} y={56} size={19} />
      </g>

      {/* Bottom-right mirrored 180-degree jumbo index */}
      <g transform="rotate(180 75 105)" data-corner-index="bottom-right">
        <RankGlyphGroup rank={rank} study={study} color={ink} x={8} y={10} width={23} height={33} />
        <SuitIconGroup suit={suit} x={19.5} y={56} size={19} />
      </g>

      {/* Center face artwork */}
      {isAce ? <AceCenterArt suit={suit} /> : null}

      {isCourt ? <CourtArtwork rank={rank} suit={suit} /> : null}

      {pipConfig ? (
        <g data-pip-count={pipConfig.pips.length}>
          {pipConfig.pips.map((pip, idx) => (
            <SuitIconGroup
              key={idx}
              suit={suit}
              x={pip.x}
              y={pip.y}
              size={pipConfig.pipSize}
              rotate={pip.inverted ? 180 : 0}
            />
          ))}
        </g>
      ) : null}
    </svg>
  );
});
