export interface PipPoint {
  x: number;
  y: number;
  inverted?: boolean;
}

/**
 * Conventional playing-card pip arrangements inside the central art zone
 * of the 150 × 210 card viewBox (x: 52..98, y: 40..170),
 * keeping clear of the jumbo top-left and bottom-right corner indices.
 */
export const NUMBER_PIP_LAYOUTS: Record<
  '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10',
  { pipSize: number; pips: readonly PipPoint[] }
> = {
  '2': {
    pipSize: 24,
    pips: [
      { x: 75, y: 48 },
      { x: 75, y: 162, inverted: true },
    ],
  },
  '3': {
    pipSize: 23,
    pips: [
      { x: 75, y: 46 },
      { x: 75, y: 105 },
      { x: 75, y: 164, inverted: true },
    ],
  },
  '4': {
    pipSize: 23,
    pips: [
      { x: 56, y: 48 },
      { x: 94, y: 48 },
      { x: 56, y: 162, inverted: true },
      { x: 94, y: 162, inverted: true },
    ],
  },
  '5': {
    pipSize: 22,
    pips: [
      { x: 56, y: 48 },
      { x: 94, y: 48 },
      { x: 75, y: 105 },
      { x: 56, y: 162, inverted: true },
      { x: 94, y: 162, inverted: true },
    ],
  },
  '6': {
    pipSize: 21,
    pips: [
      { x: 56, y: 48 },
      { x: 94, y: 48 },
      { x: 56, y: 105 },
      { x: 94, y: 105 },
      { x: 56, y: 162, inverted: true },
      { x: 94, y: 162, inverted: true },
    ],
  },
  '7': {
    pipSize: 20,
    pips: [
      { x: 56, y: 46 },
      { x: 94, y: 46 },
      { x: 75, y: 74 },
      { x: 56, y: 105 },
      { x: 94, y: 105 },
      { x: 56, y: 164, inverted: true },
      { x: 94, y: 164, inverted: true },
    ],
  },
  '8': {
    pipSize: 20,
    pips: [
      { x: 56, y: 46 },
      { x: 94, y: 46 },
      { x: 75, y: 74 },
      { x: 56, y: 105 },
      { x: 94, y: 105 },
      { x: 75, y: 136, inverted: true },
      { x: 56, y: 164, inverted: true },
      { x: 94, y: 164, inverted: true },
    ],
  },
  '9': {
    pipSize: 19,
    pips: [
      { x: 55, y: 44 },
      { x: 95, y: 44 },
      { x: 55, y: 84 },
      { x: 95, y: 84 },
      { x: 75, y: 105 },
      { x: 55, y: 126, inverted: true },
      { x: 95, y: 126, inverted: true },
      { x: 55, y: 166, inverted: true },
      { x: 95, y: 166, inverted: true },
    ],
  },
  '10': {
    pipSize: 18.5,
    pips: [
      { x: 54, y: 43 },
      { x: 96, y: 43 },
      { x: 75, y: 63 },
      { x: 54, y: 85 },
      { x: 96, y: 85 },
      { x: 54, y: 125, inverted: true },
      { x: 96, y: 125, inverted: true },
      { x: 75, y: 147, inverted: true },
      { x: 54, y: 167, inverted: true },
      { x: 96, y: 167, inverted: true },
    ],
  },
};
