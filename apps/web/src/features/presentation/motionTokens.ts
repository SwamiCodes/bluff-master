/**
 * Centralized motion tokens and timing budgets (ANIMATIONS.md §3).
 * All durations are presentation-only and never control gameplay deadlines or legality.
 */
export const MOTION_DURATIONS = {
  buttonPress: 90, // 70–110 ms
  cardSelect: 130, // 100–160 ms
  fanReflow: 170, // 140–220 ms
  dialog: 160, // 120–200 ms
  countdownStep: 1000, // 3 × 1000 ms = 3s
  shuffle: 480, // 350–600 ms
  dealMin: 950, // 900–1600 ms total
  dealMax: 1450,
  cardPlay: 230, // 180–280 ms
  passFeedback: 150, // 100–180 ms
  challengeReveal: 600, // 450–750 ms
  pileCollection: 460, // 300–600 ms
  allPassDiscard: 280, // 200–350 ms
  victoryBurst: 750, // 500–900 ms
  reducedSnap: 110, // short fade/snap in reduced-motion mode
} as const;

export const MOTION_EASING = {
  easeOut: [0.2, 0.8, 0.2, 1] as const,
  easeInOut: [0.4, 0, 0.2, 1] as const,
  cssEaseOut: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  cssEaseInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

/**
 * Bounded visual proxy caps to guarantee smooth performance even on 104-card stress hands.
 */
export const MOTION_BOUNDS = {
  shuffleProxies: 10,
  maxDealProxiesPerWave: 12,
  maxDealWaves: 4,
  maxPlayProxies: 8,
  maxCollectionProxies: 8,
  maxDiscardProxies: 6,
  maxVictoryParticles: 16,
  maxSeenEventIds: 256,
} as const;

/**
 * Compute bounded deal duration within 900–1600 ms (or reduced-motion short duration).
 */
export function computeDealDurationMs(
  playerCount: number,
  deckCount: 1 | 2,
  reducedMotion: boolean,
): number {
  if (reducedMotion) return MOTION_DURATIONS.reducedSnap;
  const base = MOTION_DURATIONS.dealMin;
  const seatFactor = Math.max(0, playerCount - 2) * 55;
  const deckFactor = deckCount === 2 ? 180 : 0;
  return Math.min(MOTION_DURATIONS.dealMax, base + seatFactor + deckFactor);
}
