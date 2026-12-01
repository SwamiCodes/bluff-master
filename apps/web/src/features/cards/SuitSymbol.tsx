import type { Suit } from '@free-arena/contracts';
import { SUIT_COLORS, SUIT_PATHS } from './suitPaths';

export interface SuitSvgProps {
  suit: Suit;
  x?: number;
  y?: number;
  size?: number;
  rotate?: number;
  fill?: string;
}

export function SuitIconGroup({
  suit,
  x = 0,
  y = 0,
  size = 24,
  rotate = 0,
  fill,
}: SuitSvgProps) {
  const scale = size / 24;
  const color = fill ?? SUIT_COLORS[suit];
  const transform =
    rotate !== 0
      ? `translate(${x}, ${y}) rotate(${rotate}) scale(${scale}) translate(-12, -12)`
      : `translate(${x}, ${y}) scale(${scale}) translate(-12, -12)`;

  return (
    <g transform={transform}>
      <path d={SUIT_PATHS[suit]} fill={color} />
    </g>
  );
}
