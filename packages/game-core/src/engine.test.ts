import { describe, expect, it } from 'vitest';
import { RANKS, type Rank } from '@free-arena/contracts';
import {
  applyCommand,
  applyPlayerConnectionChange,
  applyPlayerRemoval,
  applyTimeout,
  assertCardConservation,
  createMatch,
  createPhysicalDeck,
  createSeededRandom,
  fisherYatesShuffle,
  projectSanitizedView,
  type AuthoritativeMatchState,
} from './index.js';

function must<T>(value: T | null | undefined, label = 'value'): T {
  if (value === null || value === undefined) {
    throw new Error(`Expected ${label} to be defined`);
  }
  return value;
}

function makeSeats(count: number) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: idx === 0 ? 'You' : `CPU ${idx}`,
    isLocal: idx === 0,
    isHost: idx === 0,
    connection: idx === 0 ? ('connected' as const) : ('cpu' as const),
  }));
}

describe('packages/game-core — Authoritative Bluff Engine', () => {
  it('creates unique physical IDs for 1 & 2 decks, shuffles deterministically, and deals fairly', () => {
    const deck1 = createPhysicalDeck(1, 'm1');
    const deck2 = createPhysicalDeck(2, 'm2');
    expect(deck1).toHaveLength(52);
    expect(deck2).toHaveLength(104);
    expect(new Set(deck2.map((c) => c.id)).size).toBe(104);

    const s1 = fisherYatesShuffle(deck1, createSeededRandom(42));
    const s2 = fisherYatesShuffle(deck1, createSeededRandom(42));
    expect(s1.map((c) => c.id)).toEqual(s2.map((c) => c.id));

    const { state } = createMatch(
      { matchId: 'deal-3p', mode: 'cpu', roomCode: null, deckCount: 1, seats: makeSeats(3) },
      createSeededRandom(7),
      1000,
    );
    const counts = state.seats.map((s) => s.hand.length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(52);
    assertCardConservation(state);
  });

  it('enforces opening claim, fixed rank, 4/8 caps, duplicate IDs, ownership, and idempotency', () => {
    const { state: s0 } = createMatch(
      { matchId: 'rules-1', mode: 'cpu', roomCode: null, deckCount: 1, seats: makeSeats(3) },
      createSeededRandom(11),
      1000,
    );

    const opener = must(s0.seats.find((s) => s.id === s0.activeSeatId), 'opener');
    const other = must(s0.seats.find((s) => s.id !== s0.activeSeatId), 'other');
    const openerCard0 = must(opener.hand[0], 'openerCard0');
    const openerCard1 = must(opener.hand[1], 'openerCard1');
    const otherCard0 = must(other.hand[0], 'otherCard0');

    // Reject wrong player
    expect(
      applyCommand(
        s0,
        {
          type: 'PLAY_CARDS',
          actorId: other.id,
          cardIds: [otherCard0.id],
          claimedRank: 'A',
          actionId: 'bad-actor',
          expectedVersion: s0.stateVersion,
        },
        2000,
      ).ok,
    ).toBe(false);

    // Reject duplicate physical card IDs
    expect(
      applyCommand(
        s0,
        {
          type: 'PLAY_CARDS',
          actorId: opener.id,
          cardIds: [openerCard0.id, openerCard0.id],
          claimedRank: 'K',
          actionId: 'bad-dup',
          expectedVersion: s0.stateVersion,
        },
        2000,
      ).ok,
    ).toBe(false);

    // Reject > 4 cards in 1-deck mode
    expect(
      applyCommand(
        s0,
        {
          type: 'PLAY_CARDS',
          actorId: opener.id,
          cardIds: opener.hand.slice(0, 5).map((c) => c.id),
          claimedRank: 'K',
          actionId: 'bad-cap',
          expectedVersion: s0.stateVersion,
        },
        2000,
      ).ok,
    ).toBe(false);

    // Reject Pass on opening turn
    expect(
      applyCommand(
        s0,
        {
          type: 'PASS',
          actorId: opener.id,
          actionId: 'bad-pass',
          expectedVersion: s0.stateVersion,
        },
        2000,
      ).ok,
    ).toBe(false);

    // Accept legal opening claim
    const openRes = applyCommand(
      s0,
      {
        type: 'PLAY_CARDS',
        actorId: opener.id,
        cardIds: [openerCard0.id, openerCard1.id],
        claimedRank: 'Q',
        actionId: 'open-1',
        expectedVersion: s0.stateVersion,
      },
      2500,
    );
    expect(openRes.ok).toBe(true);
    expect(openRes.state.lockedRank).toBe('Q');
    expect(openRes.state.centerPile).toHaveLength(2);

    // Idempotent duplicate command returns cached ok without re-mutating state
    const retry = applyCommand(
      openRes.state,
      {
        type: 'PLAY_CARDS',
        actorId: opener.id,
        cardIds: [openerCard0.id, openerCard1.id],
        claimedRank: 'Q',
        actionId: 'open-1',
        expectedVersion: s0.stateVersion,
      },
      2600,
    );
    expect(retry.ok).toBe(true);
    expect(retry.state.stateVersion).toBe(openRes.state.stateVersion);
    expect(retry.events).toHaveLength(0);

    // Next player cannot change locked rank Q -> K
    const nextSeat = must(openRes.state.seats.find((s) => s.id === openRes.state.activeSeatId));
    const nextCard0 = must(nextSeat.hand[0]);
    const wrongRank = applyCommand(
      openRes.state,
      {
        type: 'PLAY_CARDS',
        actorId: nextSeat.id,
        cardIds: [nextCard0.id],
        claimedRank: 'K',
        actionId: 'wrong-rank',
        expectedVersion: openRes.state.stateVersion,
      },
      3000,
    );
    expect(wrongRank.ok).toBe(false);
    expect(wrongRank.ack.ok ? '' : wrongRank.ack.code).toBe('INVALID_RANK');
  });

  it('handles ordinary Pass, All-Pass face-down discard, and latest claimant opening next round', () => {
    const { state: s0 } = createMatch(
      { matchId: 'pass-1', mode: 'cpu', roomCode: null, deckCount: 1, seats: makeSeats(3) },
      createSeededRandom(3),
      1000,
    );

    const pA = must(s0.seats.find((s) => s.id === s0.activeSeatId));
    const pACard0 = must(pA.hand[0]);
    const r1 = applyCommand(
      s0,
      {
        type: 'PLAY_CARDS',
        actorId: pA.id,
        cardIds: [pACard0.id],
        claimedRank: 'A',
        actionId: 'a1',
        expectedVersion: s0.stateVersion,
      },
      2000,
    );

    const pBId = must(r1.state.activeSeatId);
    const r2 = applyCommand(
      r1.state,
      { type: 'PASS', actorId: pBId, actionId: 'a2', expectedVersion: r1.state.stateVersion },
      3000,
    );
    expect(r2.ok).toBe(true);
    expect(r2.state.latestClaim?.claimantId).toBe(pA.id);
    expect(r2.state.centerPile).toHaveLength(1);

    const pCId = must(r2.state.activeSeatId);
    const r3 = applyCommand(
      r2.state,
      { type: 'PASS', actorId: pCId, actionId: 'a3', expectedVersion: r2.state.stateVersion },
      4000,
    );
    expect(r3.ok).toBe(true);
    expect(r3.state.phase).toBe('ROUND_OPEN');
    expect(r3.state.activeSeatId).toBe(pA.id);
    expect(r3.state.centerPile).toHaveLength(0);
    expect(r3.state.discardedCards).toHaveLength(1);
    expect(r3.state.lockedRank).toBeNull();
    assertCardConservation(r3.state);
  });

  it('resolves truthful & false Call Bluff revealing ONLY latest batch', () => {
    const { state: s0 } = createMatch(
      { matchId: 'chal-1', mode: 'cpu', roomCode: null, deckCount: 1, seats: makeSeats(2) },
      createSeededRandom(9),
      1000,
    );

    const pA = must(s0.seats.find((s) => s.id === s0.activeSeatId));
    const trueCard = must(pA.hand[0]);
    const falseRank: Rank = trueCard.rank === 'K' ? 'Q' : 'K';

    const playTrue = applyCommand(
      s0,
      {
        type: 'PLAY_CARDS',
        actorId: pA.id,
        cardIds: [trueCard.id],
        claimedRank: trueCard.rank,
        actionId: 't1',
        expectedVersion: s0.stateVersion,
      },
      2000,
    );
    const pBId = must(playTrue.state.activeSeatId);
    const chalTrue = applyCommand(
      playTrue.state,
      {
        type: 'CALL_BLUFF',
        actorId: pBId,
        actionId: 't2',
        expectedVersion: playTrue.state.stateVersion,
      },
      3000,
    );
    expect(chalTrue.ok).toBe(true);
    expect(chalTrue.state.challengeReveal?.claimWasTrue).toBe(true);
    expect(chalTrue.state.challengeReveal?.collectorId).toBe(pBId);
    expect(chalTrue.state.activeSeatId).toBe(pBId);

    const playFalse = applyCommand(
      s0,
      {
        type: 'PLAY_CARDS',
        actorId: pA.id,
        cardIds: [trueCard.id],
        claimedRank: falseRank,
        actionId: 'f1',
        expectedVersion: s0.stateVersion,
      },
      2000,
    );
    const chalFalse = applyCommand(
      playFalse.state,
      {
        type: 'CALL_BLUFF',
        actorId: pBId,
        actionId: 'f2',
        expectedVersion: playFalse.state.stateVersion,
      },
      3000,
    );
    expect(chalFalse.ok).toBe(true);
    expect(chalFalse.state.challengeReveal?.claimWasTrue).toBe(false);
    expect(chalFalse.state.challengeReveal?.collectorId).toBe(pA.id);
    expect(chalFalse.state.activeSeatId).toBe(pA.id);
  });

  it('implements all 4 Final Claim Option A outcomes and strict deadline boundaries', () => {
    const { state: base } = createMatch(
      { matchId: 'final-1', mode: 'cpu', roomCode: null, deckCount: 1, seats: makeSeats(3) },
      createSeededRandom(12),
      1000,
    );

    const active = must(base.seats.find((s) => s.id === base.activeSeatId));
    const keptCard = must(active.hand[0]);
    const movedCards = active.hand.slice(1);
    const state: AuthoritativeMatchState = {
      ...base,
      seats: base.seats.map((s) => (s.id === active.id ? { ...s, hand: [keptCard] } : s)),
      discardedCards: [...base.discardedCards, ...movedCards],
    };
    assertCardConservation(state);

    const finalTrue = applyCommand(
      state,
      {
        type: 'PLAY_CARDS',
        actorId: active.id,
        cardIds: [keptCard.id],
        claimedRank: keptCard.rank,
        actionId: 'fin-1',
        expectedVersion: state.stateVersion,
      },
      2000,
    );
    expect(finalTrue.state.phase).toBe('FINAL_CLAIM_PENDING');
    expect(finalTrue.state.result).toBeNull();
    const responderId = must(finalTrue.state.activeSeatId);
    const deadlineMs = must(finalTrue.state.turnDeadlineMs);

    // Strict deadline: command at exact deadline ms is REJECTED
    const atDeadline = applyCommand(
      finalTrue.state,
      {
        type: 'PASS',
        actorId: responderId,
        actionId: 'late-pass',
        expectedVersion: finalTrue.state.stateVersion,
      },
      deadlineMs,
    );
    expect(atDeadline.ok).toBe(false);

    // Outcome 1: Pass -> claimant wins
    const winByPass = applyCommand(
      finalTrue.state,
      {
        type: 'PASS',
        actorId: responderId,
        actionId: 'fin-pass',
        expectedVersion: finalTrue.state.stateVersion,
      },
      5000,
    );
    expect(winByPass.state.phase).toBe('MATCH_FINISHED');
    expect(winByPass.state.winnerId).toBe(active.id);

    // Outcome 2: Timeout -> Auto Pass -> claimant wins
    const winByTimeout = applyTimeout(finalTrue.state, deadlineMs, createSeededRandom(1));
    expect(winByTimeout.state.phase).toBe('MATCH_FINISHED');
    expect(winByTimeout.state.winnerId).toBe(active.id);

    // Outcome 3: Truthful final challenge -> challenger collects pile, claimant wins
    const winByTrueChal = applyCommand(
      finalTrue.state,
      {
        type: 'CALL_BLUFF',
        actorId: responderId,
        actionId: 'fin-chal-true',
        expectedVersion: finalTrue.state.stateVersion,
      },
      5000,
    );
    expect(winByTrueChal.state.phase).toBe('MATCH_FINISHED');
    expect(winByTrueChal.state.winnerId).toBe(active.id);

    // Outcome 4: False final challenge -> claimant collects pile & game continues
    const wrongRank: Rank = keptCard.rank === 'A' ? '2' : 'A';
    const finalFalse = applyCommand(
      state,
      {
        type: 'PLAY_CARDS',
        actorId: active.id,
        cardIds: [keptCard.id],
        claimedRank: wrongRank,
        actionId: 'fin-false',
        expectedVersion: state.stateVersion,
      },
      2000,
    );
    const caughtFalse = applyCommand(
      finalFalse.state,
      {
        type: 'CALL_BLUFF',
        actorId: must(finalFalse.state.activeSeatId),
        actionId: 'fin-chal-false',
        expectedVersion: finalFalse.state.stateVersion,
      },
      5000,
    );
    expect(caughtFalse.state.phase).toBe('ROUND_OPEN');
    expect(caughtFalse.state.winnerId).toBeNull();
    expect(caughtFalse.state.activeSeatId).toBe(active.id);
    assertCardConservation(caughtFalse.state);
  });

  it('handles opening timeout, temporary disconnect, latest claimant removal, and neutral termination', () => {
    const { state: s0 } = createMatch(
      { matchId: 'life-1', mode: 'online', roomCode: 'LIFE01', deckCount: 1, seats: makeSeats(3) },
      createSeededRandom(55),
      1000,
    );

    const tOut = applyTimeout(s0, must(s0.turnDeadlineMs), createSeededRandom(2));
    expect(tOut.ok).toBe(true);
    expect(tOut.state.phase).toBe('TURN_ACTIVE');
    expect(tOut.state.latestClaim?.isAutomatic).toBe(true);
    expect(tOut.state.latestClaim?.batch[0]?.rank).toBe(tOut.state.latestClaim?.rank);

    const claimantId = must(tOut.state.latestClaim).claimantId;
    const disc = applyPlayerConnectionChange(tOut.state, claimantId, 'reconnecting');
    expect(disc.seats.find((s) => s.id === claimantId)?.hand.length).toBeGreaterThan(0);

    const rem1 = applyPlayerRemoval(disc, claimantId, 35_000);
    expect(rem1.ok).toBe(true);
    expect(rem1.state.phase).toBe('ROUND_OPEN');
    expect(rem1.state.centerPile).toHaveLength(0);
    expect(rem1.state.discardedCards).toHaveLength(1);
    assertCardConservation(rem1.state);

    const rem2 = applyPlayerRemoval(rem1.state, must(rem1.state.activeSeatId), 40_000);
    expect(rem2.state.phase).toBe('MATCH_TERMINATED_INSUFFICIENT_PLAYERS');
    expect(rem2.state.result?.outcome).toBe('insufficient_players');
    expect(rem2.state.winnerId).toBeNull();
    assertCardConservation(rem2.state);
  });

  it('preserves strict card conservation and view privacy across 250 randomized transitions', () => {
    const rng = createSeededRandom(2026);
    let { state } = createMatch(
      { matchId: 'fuzz-1', mode: 'cpu', roomCode: null, deckCount: 2, seats: makeSeats(5) },
      rng,
      1000,
    );
    let now = 2000;

    for (let step = 0; step < 250; step += 1) {
      if (state.phase === 'MATCH_FINISHED' || state.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS') {
        break;
      }
      const actorId = must(state.activeSeatId);
      const view = projectSanitizedView(state, actorId, now);
      expect(view.localHand.length).toBe(state.seats.find((s) => s.id === actorId)?.hand.length);

      let res;
      const roll = rng.nextFloat();
      if (view.legalActions.canCallBluff && roll < 0.22) {
        res = applyCommand(
          state,
          { type: 'CALL_BLUFF', actorId, actionId: `fz-${step}`, expectedVersion: state.stateVersion },
          now,
        );
      } else if (view.legalActions.canPass && roll < 0.5) {
        res = applyCommand(
          state,
          { type: 'PASS', actorId, actionId: `fz-${step}`, expectedVersion: state.stateVersion },
          now,
        );
      } else if (view.legalActions.canPlay && view.localHand.length > 0) {
        const count = Math.min(view.localHand.length, view.legalActions.maxPlayCount, 1 + rng.nextInt(3));
        const rank = view.legalActions.lockedRank ?? RANKS[rng.nextInt(RANKS.length)] ?? 'A';
        res = applyCommand(
          state,
          {
            type: 'PLAY_CARDS',
            actorId,
            cardIds: view.localHand.slice(0, count).map((c) => c.id),
            claimedRank: rank,
            actionId: `fz-${step}`,
            expectedVersion: state.stateVersion,
          },
          now,
        );
      } else {
        res = applyTimeout(state, state.turnDeadlineMs ?? now + 30_000, rng);
      }

      expect(res.ok).toBe(true);
      state = res.state;
      assertCardConservation(state);
      now += 1000;
    }
  });
});
