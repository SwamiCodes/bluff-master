import type { CpuDifficulty, GameCommand, SanitizedMatchView } from '@free-arena/contracts';

/**
 * Injectable RNG interface for deterministic CPU decision testing.
 */
export interface CpuRandomSource {
  nextFloat(): number;
  nextInt(maxExclusive: number): number;
}

/**
 * Strictly privacy-isolated input to CPU decision policies.
 * Contains ONLY the CPU's own SanitizedMatchView (its own hand + public state).
 * Never receives opponent private hands, unrevealed pile faces, or engine internals.
 */
export interface CpuDecisionInput {
  readonly view: SanitizedMatchView;
  readonly difficulty: CpuDifficulty;
  readonly turnId?: string;
}

/**
 * Proposed natural CPU thinking delay ranges (ms).
 * Tunable engineering defaults; strictly clamped below the authoritative turn deadline.
 */
export const CPU_DELAY_RANGES_MS: Record<CpuDifficulty, readonly [number, number]> = {
  easy: [700, 1500],
  medium: [900, 2000],
  hard: [1200, 2600],
};

export function computeCpuThinkDelayMs(
  difficulty: CpuDifficulty,
  remainingTurnMs: number,
  rng: CpuRandomSource,
): number {
  const [minMs, maxMs] = CPU_DELAY_RANGES_MS[difficulty];
  const raw = minMs + Math.round(rng.nextFloat() * (maxMs - minMs));
  // Never exceed authoritative deadline; leave comfortable margin for execution
  const safeMax = Math.max(150, remainingTurnMs - 1200);
  return Math.min(raw, safeMax);
}

export type CpuDecisionCommand = GameCommand;
