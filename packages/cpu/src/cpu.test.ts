import { describe, expect, it } from 'vitest';
import type { CpuDifficulty, DeckCount } from '@free-arena/contracts';
import {
  applyCommand,
  assertCardConservation,
  createMatch,
  createSeededRandom,
  projectSanitizedView,
} from '@free-arena/game-core';
import { computeCpuThinkDelayMs, decideCpuCommand } from './index.js';

function simulateMatch(
  difficulties: readonly CpuDifficulty[],
  deckCount: DeckCount,
  seed: number,
  maxTurns = 400,
): { winnerIndex: number | null; turns: number; maxDecisionMs: number; invalidCount: number } {
  const rng = createSeededRandom(seed);
  let { state } = createMatch(
    {
      matchId: `sim-${seed}`,
      mode: 'cpu',
      roomCode: null,
      deckCount,
      seats: difficulties.map((d, idx) => ({
        id: `p${idx + 1}`,
        name: `${d}-${idx + 1}`,
        isLocal: idx === 0,
        isHost: idx === 0,
        connection: 'cpu',
      })),
    },
    rng,
    1000,
  );

  let now = 2000;
  let turns = 0;
  let maxDecisionMs = 0;
  let invalidCount = 0;

  while (
    turns < maxTurns &&
    state.phase !== 'MATCH_FINISHED' &&
    state.phase !== 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS'
  ) {
    const actorId = state.activeSeatId;
    if (!actorId) break;
    const seatIdx = state.seats.findIndex((s) => s.id === actorId);
    const difficulty = difficulties[seatIdx] ?? 'medium';

    // Privacy boundary: CPU receives ONLY its own SanitizedMatchView
    const sanitizedView = projectSanitizedView(state, actorId, now);

    const t0 = performance.now();
    const cmd = decideCpuCommand(
      { view: sanitizedView, difficulty, turnId: state.turnId },
      rng,
    );
    const dt = performance.now() - t0;
    if (dt > maxDecisionMs) maxDecisionMs = dt;

    const res = applyCommand(state, { ...cmd, actorId }, now);
    if (!res.ok) {
      invalidCount += 1;
      break;
    }

    state = res.state;
    assertCardConservation(state);
    turns += 1;
    now += 1000;
  }

  const winnerIndex = state.winnerId
    ? state.seats.findIndex((s) => s.id === state.winnerId)
    : null;

  return { winnerIndex, turns, maxDecisionMs, invalidCount };
}

describe('packages/cpu — Privacy-Isolated CPU Policies & Comparative Simulations', () => {
  it('completes 2P, 3P, 4P, and 8P stress matches (1 & 2 decks) with zero invalid commands and conservation', () => {
    const configs: { diffs: CpuDifficulty[]; decks: DeckCount; seed: number }[] = [
      { diffs: ['easy', 'medium'], decks: 1, seed: 101 },
      { diffs: ['easy', 'medium', 'hard'], decks: 1, seed: 202 },
      { diffs: ['hard', 'medium', 'easy', 'hard'], decks: 1, seed: 303 },
      { diffs: ['hard', 'medium', 'easy', 'hard'], decks: 2, seed: 404 },
      {
        diffs: ['easy', 'medium', 'hard', 'easy', 'medium', 'hard', 'medium', 'hard'],
        decks: 2,
        seed: 505,
      },
    ];

    for (const cfg of configs) {
      const result = simulateMatch(cfg.diffs, cfg.decks, cfg.seed, 500);
      expect(result.invalidCount).toBe(0);
      expect(result.maxDecisionMs).toBeLessThan(25);
    }
  });

  it('clamps CPU thinking delays strictly below authoritative deadline', () => {
    const rng = createSeededRandom(77);
    expect(computeCpuThinkDelayMs('hard', 30_000, rng)).toBeLessThanOrEqual(2600);
    expect(computeCpuThinkDelayMs('hard', 2000, rng)).toBeLessThanOrEqual(800);
  });

  it('demonstrates Hard CPU outperforms Easy CPU over 60 seeded 2-player matches', () => {
    const sampleSize = 60;
    let hardWins = 0;
    let easyWins = 0;
    let unfinished = 0;
    let peakDecisionMs = 0;

    for (let i = 0; i < sampleSize; i += 1) {
      const res = simulateMatch(['hard', 'easy'], 1, 1000 + i, 400);
      expect(res.invalidCount).toBe(0);
      if (res.maxDecisionMs > peakDecisionMs) peakDecisionMs = res.maxDecisionMs;
      if (res.winnerIndex === 0) hardWins += 1;
      else if (res.winnerIndex === 1) easyWins += 1;
      else unfinished += 1;
    }

    // Hard must win meaningfully more matches than Easy without cheating
    expect(hardWins).toBeGreaterThan(easyWins);
    expect(unfinished).toBeLessThan(sampleSize * 0.25);
    expect(peakDecisionMs).toBeLessThan(25);
  });
});
