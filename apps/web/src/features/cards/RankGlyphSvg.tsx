import type { Rank } from '@free-arena/contracts';
import { RANK_GLYPHS_BY_STUDY, type TypographyStudyId } from './rankGlyphs';

export interface RankGlyphGroupProps {
  rank: Rank;
  study: TypographyStudyId;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Renders an original SVG path-based rank glyph inside a parent SVG.
 * Normalized glyph box is 28 × 40; scaled cleanly to requested width/height.
 */
export function RankGlyphGroup({
  rank,
  study,
  color,
  x,
  y,
  width,
  height,
}: RankGlyphGroupProps) {
  const glyph = RANK_GLYPHS_BY_STUDY[study][rank];
  const scaleX = width / 28;
  const scaleY = height / 40;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scaleX}, ${scaleY})`}
      data-rank-glyph={rank}
      data-typography-study={study}
    >
      {glyph.strokes.map((d, idx) => (
        <path
          key={`s-${idx}`}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={glyph.strokeWidth}
          strokeLinecap={glyph.lineCap ?? 'round'}
          strokeLinejoin={glyph.lineJoin ?? 'round'}
        />
      ))}
      {glyph.fills?.map((d, idx) => (
        <path key={`f-${idx}`} d={d} fill={color} />
      ))}
    </g>
  );
}

export interface StandaloneRankGlyphProps {
  rank: Rank;
  study: TypographyStudyId;
  color?: string;
  className?: string;
}

export function StandaloneRankGlyph({
  rank,
  study,
  color = '#111111',
  className = 'h-12 w-9',
}: StandaloneRankGlyphProps) {
  const glyph = RANK_GLYPHS_BY_STUDY[study][rank];
  return (
    <svg
      viewBox="0 0 28 40"
      className={className}
      role="img"
      aria-label={`Rank ${rank} (${study})`}
    >
      {glyph.strokes.map((d, idx) => (
        <path
          key={`s-${idx}`}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={glyph.strokeWidth}
          strokeLinecap={glyph.lineCap ?? 'round'}
          strokeLinejoin={glyph.lineJoin ?? 'round'}
        />
      ))}
      {glyph.fills?.map((d, idx) => (
        <path key={`f-${idx}`} d={d} fill={color} />
      ))}
    </svg>
  );
}
