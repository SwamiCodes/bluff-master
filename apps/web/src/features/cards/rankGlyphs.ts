import type { Rank } from '@free-arena/contracts';

export type TypographyStudyId = 'optionA' | 'optionB' | 'optionC';

export interface TypographyStudyMeta {
  id: TypographyStudyId;
  name: string;
  shortLabel: string;
  description: string;
}

export const TYPOGRAPHY_STUDIES: readonly TypographyStudyMeta[] = [
  {
    id: 'optionA',
    name: 'Option A — Reference-Inspired Classic Condensed',
    shortLabel: 'Option A · Classic Condensed',
    description:
      'Tall humanist condensed numerals paired with restrained flared classic court letters (A, K, Q, J). Balanced traditional card feel.',
  },
  {
    id: 'optionB',
    name: 'Option B — Premium Condensed Serif',
    shortLabel: 'Option B · Condensed Serif',
    description:
      'Engraved heritage playing-card style with crisp bracketed serifs on court letters and refined serif numeral terminals.',
  },
  {
    id: 'optionC',
    name: 'Option C — Modern Mobile Jumbo-Index',
    shortLabel: 'Option C · Mobile Jumbo',
    description:
      'Bold, high-aperture geometric condensed strokes engineered for instant legibility at 48–60px overlapping phone widths.',
  },
] as const;

export const STUDY_SAMPLE_RANKS: readonly Rank[] = ['A', 'K', 'Q', 'J', '10', '3', '6', '9'];

/**
 * Glyph definition rendered inside a normalized 28 × 40 viewBox (tall condensed).
 * Uses original SVG paths only — zero dependency on OS or web fonts.
 */
export interface RankGlyphPath {
  /** Stroke-based paths */
  strokes: readonly string[];
  /** Optional filled details (serif wedges, terminals, crossbars) */
  fills?: readonly string[];
  strokeWidth: number;
  lineCap?: 'butt' | 'round' | 'square';
  lineJoin?: 'miter' | 'round' | 'bevel';
}

const OPTION_A_GLYPHS: Record<Rank, RankGlyphPath> = {
  A: {
    strokes: ['M 5.5 36.5 L 14 4 L 22.5 36.5', 'M 8.2 26.2 L 19.8 26.2'],
    fills: [
      'M 2.5 35.2 H 8.8 V 37.8 H 2.5 Z',
      'M 19.2 35.2 H 25.5 V 37.8 H 19.2 Z',
    ],
    strokeWidth: 3.5,
    lineCap: 'butt',
    lineJoin: 'miter',
  },
  K: {
    strokes: [
      'M 6.5 3.5 L 6.5 36.5',
      'M 21.8 4.2 L 7.2 21.2',
      'M 12.2 15.8 L 22.4 36.2',
    ],
    fills: [
      'M 3.6 2.8 H 9.6 V 5.2 H 3.6 Z',
      'M 3.6 35.2 H 9.6 V 37.6 H 3.6 Z',
      'M 18.8 35.2 H 25.0 V 37.6 H 18.8 Z',
    ],
    strokeWidth: 3.5,
    lineCap: 'butt',
    lineJoin: 'miter',
  },
  Q: {
    strokes: [
      'M 14 4.2 C 7.2 4.2 5.2 10.8 5.2 20 C 5.2 29.2 7.2 35.8 14 35.8 C 20.8 35.8 22.8 29.2 22.8 20 C 22.8 10.8 20.8 4.2 14 4.2 Z',
      'M 15.8 28.4 L 23.8 37.6',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  J: {
    strokes: [
      'M 19.5 4.2 L 19.5 26.8 C 19.5 33.2 16.5 36.2 11.8 36.2 C 7.6 36.2 5.4 33.5 5.2 29.2',
    ],
    fills: ['M 15.2 2.8 H 23.6 V 5.4 H 15.2 Z'],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '10': {
    strokes: [
      'M 5.6 5.2 L 5.6 36.2',
      'M 2.4 9.2 L 5.8 5.4',
      'M 2.6 36.2 L 8.6 36.2',
      'M 18.4 4.6 C 13.8 4.6 12.2 10.4 12.2 20.2 C 12.2 30.0 13.8 35.8 18.4 35.8 C 23.0 35.8 24.6 30.0 24.6 20.2 C 24.6 10.4 23.0 4.6 18.4 4.6 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '2': {
    strokes: [
      'M 6.5 11.2 C 6.8 6.4 9.8 4.2 14.2 4.2 C 18.8 4.2 21.6 6.8 21.6 11.4 C 21.6 16.2 18.4 19.6 12.6 25.4 L 6.2 35.6 L 22.4 35.6',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '3': {
    strokes: [
      'M 6.8 9.2 C 7.6 5.6 10.4 4.2 14.2 4.2 C 18.6 4.2 21.4 6.6 21.4 11.0 C 21.4 15.2 18.6 18.2 13.4 18.8 C 19.0 19.4 22.2 22.6 22.2 27.6 C 22.2 32.8 18.8 36.0 13.8 36.0 C 9.6 36.0 6.8 34.0 5.8 30.6',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '4': {
    strokes: ['M 18.8 36.0 L 18.8 4.8 L 5.4 25.8 L 23.2 25.8'],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '5': {
    strokes: [
      'M 21.2 4.6 L 7.6 4.6 L 6.6 18.4 C 8.4 16.8 10.8 16.0 13.8 16.0 C 19.2 16.0 22.2 19.4 22.2 25.8 C 22.2 32.2 18.8 36.0 13.6 36.0 C 9.4 36.0 6.6 34.0 5.6 30.8',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '6': {
    strokes: [
      'M 20.6 7.8 C 19.2 5.2 16.8 4.2 14.0 4.2 C 8.4 4.2 5.8 10.6 5.8 21.0 C 5.8 31.2 8.8 36.0 14.2 36.0 C 19.4 36.0 22.4 32.4 22.4 26.2 C 22.4 20.2 19.4 16.8 14.4 16.8 C 10.4 16.8 7.4 18.8 6.2 22.2',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '7': {
    strokes: ['M 5.6 4.6 L 22.4 4.6 L 11.4 36.2'],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '8': {
    strokes: [
      'M 14 18.6 C 9.2 18.6 6.8 15.8 6.8 11.2 C 6.8 6.8 9.6 4.2 14 4.2 C 18.4 4.2 21.2 6.8 21.2 11.2 C 21.2 15.8 18.8 18.6 14 18.6 Z',
      'M 14 18.6 C 8.4 18.6 5.6 22.0 5.6 27.4 C 5.6 32.8 8.8 36.0 14 36.0 C 19.2 36.0 22.4 32.8 22.4 27.4 C 22.4 22.0 19.6 18.6 14 18.6 Z',
    ],
    strokeWidth: 3.4,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '9': {
    strokes: [
      'M 7.4 32.2 C 8.8 34.8 11.2 35.8 14.0 35.8 C 19.6 35.8 22.2 29.4 22.2 19.0 C 22.2 8.8 19.2 4.2 13.8 4.2 C 8.6 4.2 5.6 7.8 5.6 14.0 C 5.6 20.0 8.6 23.4 13.6 23.4 C 17.6 23.4 20.6 21.4 21.8 18.0',
    ],
    strokeWidth: 3.5,
    lineCap: 'round',
    lineJoin: 'round',
  },
};

const OPTION_B_GLYPHS: Record<Rank, RankGlyphPath> = {
  A: {
    strokes: ['M 6.0 36.2 L 14 4.5 L 22.0 36.2', 'M 8.6 26.8 L 19.4 26.8'],
    fills: [
      'M 2.0 35.2 H 10.0 V 37.8 H 2.0 Z',
      'M 18.0 35.2 H 26.0 V 37.8 H 18.0 Z',
      'M 11.6 2.8 H 16.4 V 5.0 H 11.6 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'butt',
    lineJoin: 'miter',
  },
  K: {
    strokes: [
      'M 7.0 4.0 L 7.0 36.0',
      'M 21.6 4.4 L 7.6 21.6',
      'M 12.6 16.0 L 22.0 36.0',
    ],
    fills: [
      'M 3.0 2.8 H 11.0 V 5.2 H 3.0 Z',
      'M 3.0 35.0 H 11.0 V 37.6 H 3.0 Z',
      'M 17.6 2.8 H 25.0 V 5.2 H 17.6 Z',
      'M 17.8 35.0 H 25.4 V 37.6 H 17.8 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'butt',
    lineJoin: 'miter',
  },
  Q: {
    strokes: [
      'M 14 4.2 C 7.4 4.2 5.4 10.6 5.4 20 C 5.4 29.4 7.4 35.8 14 35.8 C 20.6 35.8 22.6 29.4 22.6 20 C 22.6 10.6 20.6 4.2 14 4.2 Z',
      'M 14.8 29.2 C 18.4 30.8 20.6 35.2 24.4 37.2',
    ],
    fills: ['M 22.6 35.6 L 25.8 36.8 L 24.4 38.6 L 21.4 37.2 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  J: {
    strokes: [
      'M 19.2 4.4 L 19.2 26.8 C 19.2 33.4 16.2 36.2 11.4 36.2 C 7.4 36.2 5.2 33.8 5.2 29.8',
    ],
    fills: [
      'M 13.8 2.8 H 24.6 V 5.4 H 13.8 Z',
      'M 3.6 28.4 A 2.2 2.2 0 1 0 7.6 28.4 A 2.2 2.2 0 1 0 3.6 28.4 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'butt',
    lineJoin: 'round',
  },
  '10': {
    strokes: [
      'M 5.6 5.2 L 5.6 36.0',
      'M 2.4 9.0 L 5.8 5.2',
      'M 18.6 4.6 C 14.0 4.6 12.6 10.4 12.6 20.2 C 12.6 30.0 14.0 35.8 18.6 35.8 C 23.2 35.8 24.6 30.0 24.6 20.2 C 24.6 10.4 23.2 4.6 18.6 4.6 Z',
    ],
    fills: ['M 2.0 35.0 H 9.2 V 37.4 H 2.0 Z'],
    strokeWidth: 2.8,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '2': {
    strokes: [
      'M 6.6 11.4 C 6.8 6.4 9.8 4.2 14.2 4.2 C 18.6 4.2 21.4 6.8 21.4 11.4 C 21.4 16.4 18.2 19.8 12.4 25.6 L 6.4 35.6 L 22.4 35.6',
    ],
    fills: ['M 20.8 31.6 H 23.6 V 37.0 H 20.8 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '3': {
    strokes: [
      'M 7.0 9.4 C 7.8 5.6 10.4 4.2 14.2 4.2 C 18.4 4.2 21.2 6.6 21.2 11.0 C 21.2 15.2 18.4 18.0 13.4 18.8 C 19.0 19.4 22.0 22.6 22.0 27.6 C 22.0 32.8 18.6 36.0 13.8 36.0 C 9.6 36.0 7.0 34.0 6.0 30.8',
    ],
    fills: [
      'M 5.4 9.0 A 1.9 1.9 0 1 0 8.8 9.0 A 1.9 1.9 0 1 0 5.4 9.0 Z',
      'M 4.4 30.6 A 1.9 1.9 0 1 0 8.0 30.6 A 1.9 1.9 0 1 0 4.4 30.6 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '4': {
    strokes: ['M 18.6 35.8 L 18.6 4.8 L 5.6 25.8 L 23.0 25.8'],
    fills: ['M 14.6 35.0 H 22.6 V 37.4 H 14.6 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '5': {
    strokes: [
      'M 21.2 4.6 L 7.8 4.6 L 6.8 18.4 C 8.6 16.8 10.8 16.0 13.8 16.0 C 19.0 16.0 22.0 19.4 22.0 25.8 C 22.0 32.2 18.6 36.0 13.6 36.0 C 9.6 36.0 6.8 34.0 5.8 31.0',
    ],
    fills: ['M 4.4 30.8 A 1.9 1.9 0 1 0 7.8 30.8 A 1.9 1.9 0 1 0 4.4 30.8 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '6': {
    strokes: [
      'M 20.4 8.0 C 19.0 5.2 16.6 4.2 14.0 4.2 C 8.4 4.2 6.0 10.6 6.0 21.0 C 6.0 31.2 9.0 36.0 14.2 36.0 C 19.2 36.0 22.2 32.4 22.2 26.2 C 22.2 20.2 19.2 16.8 14.4 16.8 C 10.4 16.8 7.6 18.8 6.4 22.2',
    ],
    fills: ['M 18.8 8.0 A 1.9 1.9 0 1 0 22.2 8.0 A 1.9 1.9 0 1 0 18.8 8.0 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '7': {
    strokes: ['M 5.8 4.6 L 22.2 4.6 L 11.8 36.0'],
    fills: ['M 4.6 3.6 H 7.4 V 9.2 H 4.6 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '8': {
    strokes: [
      'M 14 18.6 C 9.4 18.6 7.0 15.8 7.0 11.2 C 7.0 6.8 9.8 4.2 14 4.2 C 18.2 4.2 21.0 6.8 21.0 11.2 C 21.0 15.8 18.6 18.6 14 18.6 Z',
      'M 14 18.6 C 8.6 18.6 5.8 22.0 5.8 27.4 C 5.8 32.8 9.0 36.0 14 36.0 C 19.0 36.0 22.2 32.8 22.2 27.4 C 22.2 22.0 19.4 18.6 14 18.6 Z',
    ],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '9': {
    strokes: [
      'M 7.6 32.0 C 9.0 34.8 11.4 35.8 14.0 35.8 C 19.6 35.8 22.0 29.4 22.0 19.0 C 22.0 8.8 19.0 4.2 13.8 4.2 C 8.8 4.2 5.8 7.8 5.8 14.0 C 5.8 20.0 8.8 23.4 13.6 23.4 C 17.6 23.4 20.4 21.4 21.6 18.0',
    ],
    fills: ['M 5.8 32.0 A 1.9 1.9 0 1 0 9.2 32.0 A 1.9 1.9 0 1 0 5.8 32.0 Z'],
    strokeWidth: 3.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
};

const OPTION_C_GLYPHS: Record<Rank, RankGlyphPath> = {
  A: {
    strokes: ['M 5.2 36.2 L 14 4.2 L 22.8 36.2', 'M 7.8 26.2 L 20.2 26.2'],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  K: {
    strokes: ['M 6.4 4.2 L 6.4 36.0', 'M 22.0 4.4 L 7.2 21.0', 'M 12.6 15.8 L 22.6 36.0'],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  Q: {
    strokes: [
      'M 14 4.4 C 7.2 4.4 5.2 10.6 5.2 20.0 C 5.2 29.4 7.2 35.6 14 35.6 C 20.8 35.6 22.8 29.4 22.8 20.0 C 22.8 10.6 20.8 4.4 14 4.4 Z',
      'M 16.4 28.0 L 23.8 37.0',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  J: {
    strokes: [
      'M 19.6 4.4 L 19.6 26.4 C 19.6 32.8 16.6 35.8 11.8 35.8 C 7.6 35.8 5.4 33.2 5.0 28.8',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '10': {
    strokes: [
      'M 5.4 5.0 L 5.4 35.8',
      'M 2.2 9.4 L 5.4 5.0',
      'M 18.4 4.8 C 13.8 4.8 12.2 10.4 12.2 20.2 C 12.2 30.0 13.8 35.6 18.4 35.6 C 23.0 35.6 24.6 30.0 24.6 20.2 C 24.6 10.4 23.0 4.8 18.4 4.8 Z',
    ],
    strokeWidth: 3.6,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '2': {
    strokes: [
      'M 6.2 11.2 C 6.6 6.4 9.8 4.2 14.2 4.2 C 19.0 4.2 21.8 6.8 21.8 11.6 C 21.8 16.4 18.4 20.0 12.6 25.4 L 6.0 35.4 L 22.6 35.4',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '3': {
    strokes: [
      'M 6.4 9.0 C 7.4 5.6 10.4 4.2 14.2 4.2 C 18.8 4.2 21.6 6.6 21.6 11.0 C 21.6 15.2 18.6 18.0 13.2 18.8 C 19.2 19.4 22.4 22.6 22.4 27.6 C 22.4 32.8 18.8 35.8 13.8 35.8 C 9.4 35.8 6.6 33.8 5.6 30.6',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '4': {
    strokes: ['M 18.8 35.8 L 18.8 4.8 L 5.2 25.6 L 23.4 25.6'],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '5': {
    strokes: [
      'M 21.4 4.6 L 7.4 4.6 L 6.4 18.4 C 8.4 16.8 10.8 16.0 13.8 16.0 C 19.4 16.0 22.4 19.4 22.4 25.8 C 22.4 32.2 18.8 35.8 13.6 35.8 C 9.2 35.8 6.4 33.8 5.4 30.6',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '6': {
    strokes: [
      'M 20.6 7.4 C 19.0 5.0 16.6 4.2 14.0 4.2 C 8.2 4.2 5.6 10.6 5.6 21.0 C 5.6 31.2 8.8 35.8 14.2 35.8 C 19.6 35.8 22.6 32.2 22.6 26.2 C 22.6 20.2 19.6 16.8 14.4 16.8 C 10.2 16.8 7.2 18.8 6.0 22.2',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '7': {
    strokes: ['M 5.4 4.6 L 22.6 4.6 L 11.2 35.8'],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '8': {
    strokes: [
      'M 14 18.6 C 9.0 18.6 6.6 15.8 6.6 11.2 C 6.6 6.8 9.6 4.2 14 4.2 C 18.4 4.2 21.4 6.8 21.4 11.2 C 21.4 15.8 19.0 18.6 14 18.6 Z',
      'M 14 18.6 C 8.2 18.6 5.4 22.0 5.4 27.4 C 5.4 32.8 8.8 35.8 14 35.8 C 19.2 35.8 22.6 32.8 22.6 27.4 C 22.6 22.0 19.8 18.6 14 18.6 Z',
    ],
    strokeWidth: 3.9,
    lineCap: 'round',
    lineJoin: 'round',
  },
  '9': {
    strokes: [
      'M 7.4 32.6 C 9.0 35.0 11.4 35.8 14.0 35.8 C 19.8 35.8 22.4 29.4 22.4 19.0 C 22.4 8.8 19.2 4.2 13.8 4.2 C 8.4 4.2 5.4 7.8 5.4 14.0 C 5.4 20.0 8.4 23.4 13.6 23.4 C 17.8 23.4 20.8 21.4 22.0 18.0',
    ],
    strokeWidth: 4.1,
    lineCap: 'round',
    lineJoin: 'round',
  },
};

export const RANK_GLYPHS_BY_STUDY: Record<TypographyStudyId, Record<Rank, RankGlyphPath>> = {
  optionA: OPTION_A_GLYPHS,
  optionB: OPTION_B_GLYPHS,
  optionC: OPTION_C_GLYPHS,
};
