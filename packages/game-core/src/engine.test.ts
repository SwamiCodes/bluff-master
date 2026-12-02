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
    expect(chalTrue.state.challengeReveal?.isTruthful).toBe(true);
    expect(chalTrue.state.challengeReveal?.isBluff).toBe(false);
    expect(chalTrue.state.challengeReveal?.challengeWinnerId).toBe(pA.id);
    expect(chalTrue.state.challengeReveal?.challengeLoserId).toBe(pBId);
    expect(chalTrue.state.challengeReveal?.pileCollectorId).toBe(pBId);
    expect(chalTrue.state.challengeReveal?.collectorId).toBe(pBId);
    expect(chalTrue.state.challengeReveal?.nextRoundOpenerId).toBe(pA.id);
    expect(chalTrue.state.activeSeatId).toBe(pA.id);
    expect(chalTrue.events.map((e) => e.type)).toEqual([
      'CHALLENGE_ACCEPTED',
      'REVEAL_RESOLVED',
      'PILE_TRANSFERRED',
      'ROUND_STARTED',
    ]);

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
    expect(chalFalse.state.challengeReveal?.isTruthful).toBe(false);
    expect(chalFalse.state.challengeReveal?.isBluff).toBe(true);
    expect(chalFalse.state.challengeReveal?.challengeWinnerId).toBe(pBId);
    expect(chalFalse.state.challengeReveal?.challengeLoserId).toBe(pA.id);
    expect(chalFalse.state.challengeReveal?.pileCollectorId).toBe(pA.id);
    expect(chalFalse.state.challengeReveal?.collectorId).toBe(pA.id);
    expect(chalFalse.state.challengeReveal?.nextRoundOpenerId).toBe(pBId);
    expect(chalFalse.state.activeSeatId).toBe(pBId);
    expect(chalFalse.events.map((e) => e.type)).toEqual([
      'CHALLENGE_ACCEPTED',
      'REVEAL_RESOLVED',
      'PILE_TRANSFERRED',
      'ROUND_STARTED',
    ]);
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

    // Outcome 3 (R36): Truthful final challenge -> challenger collects pile, claimant wins, no new round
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
    expect(winByTrueChal.state.challengeReveal?.isTruthful).toBe(true);
    expect(winByTrueChal.state.challengeReveal?.challengeWinnerId).toBe(active.id);
    expect(winByTrueChal.state.challengeReveal?.pileCollectorId).toBe(responderId);
    expect(winByTrueChal.state.challengeReveal?.nextRoundOpenerId).toBeNull();
    expect(winByTrueChal.events.map((e) => e.type)).toEqual([
      'CHALLENGE_ACCEPTED',
      'REVEAL_RESOLVED',
      'PILE_TRANSFERRED',
      'MATCH_ENDED',
    ]);

    // Outcome 4 (R35): False final challenge -> claimant collects pile & challenger (winner) opens next round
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
    const falseResponderId = must(finalFalse.state.activeSeatId);
    const caughtFalse = applyCommand(
      finalFalse.state,
      {
        type: 'CALL_BLUFF',
        actorId: falseResponderId,
        actionId: 'fin-chal-false',
        expectedVersion: finalFalse.state.stateVersion,
      },
      5000,
    );
    expect(caughtFalse.state.phase).toBe('ROUND_OPEN');
    expect(caughtFalse.state.winnerId).toBeNull();
    expect(caughtFalse.state.challengeReveal?.isBluff).toBe(true);
    expect(caughtFalse.state.challengeReveal?.challengeWinnerId).toBe(falseResponderId);
    expect(caughtFalse.state.challengeReveal?.pileCollectorId).toBe(active.id);
    expect(caughtFalse.state.challengeReveal?.nextRoundOpenerId).toBe(falseResponderId);
    expect(caughtFalse.state.activeSeatId).toBe(falseResponderId);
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

  it('verifies owner examples C01–C04 (R28–R31) with exact collector, opener, and latest-batch privacy', () => {
    const buildFourPlayerScenario = (
      p1Truthy: boolean,
      p2Truthy: boolean,
      p3Passes: boolean,
    ) => {
      const { state: base } = createMatch(
        { matchId: 'c-ex', mode: 'online', roomCode: 'EX0001', deckCount: 1, seats: makeSeats(4) },
        createSeededRandom(101),
        1000,
      );
      const allCards = base.seats.flatMap((s) => s.hand);
      const kings = allCards.filter((c) => c.rank === 'K');
      const nonKings = allCards.filter((c) => c.rank !== 'K');
      expect(kings.length).toBe(4);

      const p1Play = p1Truthy ? [must(kings[0]), must(kings[1])] : [must(kings[0]), must(nonKings[0])];
      const p2Play = p2Truthy ? [must(kings[2])] : [must(nonKings[1])];
      const usedIds = new Set([...p1Play, ...p2Play].map((c) => c.id));
      const remaining = allCards.filter((c) => !usedIds.has(c.id));

      // Distribute remaining cards evenly across p1..p4 so all seats remain non-final
      const hands: [typeof allCards, typeof allCards, typeof allCards, typeof allCards] = [
        [...p1Play],
        [...p2Play],
        [],
        [],
      ];
      remaining.forEach((card, i) => {
        hands[i % 4]?.push(card);
      });

      let state: AuthoritativeMatchState = {
        ...base,
        activeSeatId: 'p1',
        turnDeadlineMs: 31_000,
        seats: base.seats.map((s, idx) => ({ ...s, hand: hands[idx] ?? [] })),
      };
      assertCardConservation(state);

      // P1 claims 2 Kings
      const r1 = applyCommand(
        state,
        {
          type: 'PLAY_CARDS',
          actorId: 'p1',
          cardIds: p1Play.map((c) => c.id),
          claimedRank: 'K',
          actionId: 'c-p1',
          expectedVersion: state.stateVersion,
        },
        2000,
      );
      expect(r1.ok).toBe(true);
      state = r1.state;

      // P2 claims 1 King
      const r2 = applyCommand(
        state,
        {
          type: 'PLAY_CARDS',
          actorId: 'p2',
          cardIds: p2Play.map((c) => c.id),
          claimedRank: 'K',
          actionId: 'c-p2',
          expectedVersion: state.stateVersion,
        },
        3000,
      );
      expect(r2.ok).toBe(true);
      state = r2.state;

      if (p3Passes) {
        const r3 = applyCommand(
          state,
          {
            type: 'PASS',
            actorId: 'p3',
            actionId: 'c-p3-pass',
            expectedVersion: state.stateVersion,
          },
          4000,
        );
        expect(r3.ok).toBe(true);
        state = r3.state;
      }

      const challengerId = p3Passes ? 'p4' : 'p3';
      const beforeHands = new Map(state.seats.map((s) => [s.id, s.hand.length]));
      const rChal = applyCommand(
        state,
        {
          type: 'CALL_BLUFF',
          actorId: challengerId,
          actionId: 'c-chal',
          expectedVersion: state.stateVersion,
        },
        5000,
      );
      expect(rChal.ok).toBe(true);
      assertCardConservation(rChal.state);
      return { res: rChal, p2Play, beforeHands };
    };

    // C01 (R28): P1=TRUE, P2=TRUE, P3 calls Bluff -> P2 wins & opens; P3 collects 3 cards
    const c01 = buildFourPlayerScenario(true, true, false);
    expect(c01.res.state.challengeReveal?.isTruthful).toBe(true);
    expect(c01.res.state.challengeReveal?.challengeWinnerId).toBe('p2');
    expect(c01.res.state.challengeReveal?.pileCollectorId).toBe('p3');
    expect(c01.res.state.challengeReveal?.pileCountCollected).toBe(3);
    expect(c01.res.state.challengeReveal?.revealedCards.map((c) => c.id)).toEqual(c01.p2Play.map((c) => c.id));
    expect(c01.res.state.activeSeatId).toBe('p2');
    expect(c01.res.state.seats.find((s) => s.id === 'p3')?.hand.length).toBe(
      (c01.beforeHands.get('p3') ?? 0) + 3,
    );

    // C02 (R29): P1=TRUE, P2=FALSE, P3 calls Bluff -> P3 wins & opens; P2 collects 3 cards
    const c02 = buildFourPlayerScenario(true, false, false);
    expect(c02.res.state.challengeReveal?.isBluff).toBe(true);
    expect(c02.res.state.challengeReveal?.challengeWinnerId).toBe('p3');
    expect(c02.res.state.challengeReveal?.pileCollectorId).toBe('p2');
    expect(c02.res.state.challengeReveal?.pileCountCollected).toBe(3);
    expect(c02.res.state.activeSeatId).toBe('p3');

    // C03 (R30): P1=TRUE, P2=FALSE, P3 passes, P4 calls Bluff -> P4 wins & opens; P2 collects 3 cards
    const c03 = buildFourPlayerScenario(true, false, true);
    expect(c03.res.state.challengeReveal?.isBluff).toBe(true);
    expect(c03.res.state.challengeReveal?.challengeWinnerId).toBe('p4');
    expect(c03.res.state.challengeReveal?.pileCollectorId).toBe('p2');
    expect(c03.res.state.challengeReveal?.pileCountCollected).toBe(3);
    expect(c03.res.state.activeSeatId).toBe('p4');

    // C04 (R31): P1=FALSE (earlier!), P2=TRUE (latest!), P3 passes, P4 calls Bluff -> P2 wins & opens; P4 collects 3 cards; ONLY P2's card revealed!
    const c04 = buildFourPlayerScenario(false, true, true);
    expect(c04.res.state.challengeReveal?.isTruthful).toBe(true);
    expect(c04.res.state.challengeReveal?.challengeWinnerId).toBe('p2');
    expect(c04.res.state.challengeReveal?.pileCollectorId).toBe('p4');
    expect(c04.res.state.challengeReveal?.pileCountCollected).toBe(3);
    expect(c04.res.state.challengeReveal?.revealedCards).toHaveLength(1);
    expect(c04.res.state.challengeReveal?.revealedCards[0]?.id).toBe(c04.p2Play[0]?.id);
    expect(c04.res.state.activeSeatId).toBe('p2');
  });

  it('verifies all 336 ordinary challenge role/outcome combinations across 2–8 players (R32–R34)', () => {
    let totalVerified = 0;

    for (let n = 2; n <= 8; n += 1) {
      const deckCount: 1 | 2 = n <= 4 ? 1 : 2;
      const { state: base } = createMatch(
        { matchId: `m-${n}p`, mode: 'online', roomCode: `N0000${n}`, deckCount, seats: makeSeats(n) },
        createSeededRandom(300 + n),
        1000,
      );

      for (let cIdx = 0; cIdx < n; cIdx += 1) {
        const claimantId = `p${cIdx + 1}`;
        for (let hIdx = 0; hIdx < n; hIdx += 1) {
          if (hIdx === cIdx) continue;
          const challengerId = `p${hIdx + 1}`;

          for (const isTruthful of [true, false]) {
            let state: AuthoritativeMatchState = {
              ...base,
              activeSeatId: claimantId,
              turnDeadlineMs: 31_000,
            };
            const claimantSeat = must(state.seats.find((s) => s.id === claimantId));
            const playedCard = must(claimantSeat.hand[0]);
            const claimedRank: Rank = isTruthful
              ? playedCard.rank
              : playedCard.rank === 'K'
                ? 'Q'
                : 'K';

            // Claimant opens round
            const playRes = applyCommand(
              state,
              {
                type: 'PLAY_CARDS',
                actorId: claimantId,
                cardIds: [playedCard.id],
                claimedRank,
                actionId: `p-${n}-${cIdx}-${hIdx}-${isTruthful ? 't' : 'f'}`,
                expectedVersion: state.stateVersion,
              },
              2000,
            );
            expect(playRes.ok).toBe(true);
            state = playRes.state;

            // Every intervening seat clockwise passes until eligibility reaches challengerId (including wrap-around!)
            let stepTime = 3000;
            while (state.activeSeatId !== challengerId) {
              const passerId = must(state.activeSeatId);
              const passRes = applyCommand(
                state,
                {
                  type: 'PASS',
                  actorId: passerId,
                  actionId: `pass-${passerId}-${stepTime}`,
                  expectedVersion: state.stateVersion,
                },
                stepTime,
              );
              expect(passRes.ok).toBe(true);
              state = passRes.state;
              stepTime += 100;
            }

            // Challenger calls Bluff
            const chalRes = applyCommand(
              state,
              {
                type: 'CALL_BLUFF',
                actorId: challengerId,
                actionId: `chal-${n}-${cIdx}-${hIdx}-${isTruthful ? 't' : 'f'}`,
                expectedVersion: state.stateVersion,
              },
              stepTime + 100,
            );
            expect(chalRes.ok).toBe(true);
            assertCardConservation(chalRes.state);

            const expectedWinner = isTruthful ? claimantId : challengerId;
            const expectedLoser = isTruthful ? challengerId : claimantId;
            const rev = must(chalRes.state.challengeReveal);

            expect(rev.isTruthful).toBe(isTruthful);
            expect(rev.isBluff).toBe(!isTruthful);
            expect(rev.challengeWinnerId).toBe(expectedWinner);
            expect(rev.challengeLoserId).toBe(expectedLoser);
            expect(rev.pileCollectorId).toBe(expectedLoser);
            expect(rev.nextRoundOpenerId).toBe(expectedWinner);
            expect(chalRes.state.phase).toBe('ROUND_OPEN');
            expect(chalRes.state.activeSeatId).toBe(expectedWinner);
            expect(chalRes.state.centerPile).toHaveLength(0);
            expect(chalRes.state.lockedRank).toBeNull();
            expect(chalRes.state.latestClaim).toBeNull();
            expect(chalRes.state.passedSinceLastPlay).toHaveLength(0);

            // Verify personalized view & privacy (R34) for opener vs loser
            const openerView = projectSanitizedView(chalRes.state, expectedWinner, stepTime + 200);
            expect(openerView.statusMessage).toContain('YOUR TURN');
            expect(openerView.legalActions.canChooseOpeningRank).toBe(true);
            const loserView = projectSanitizedView(chalRes.state, expectedLoser, stepTime + 200);
            expect(loserView.statusMessage).not.toContain('YOUR TURN');
            expect(loserView.legalActions.canPlay).toBe(false);

            totalVerified += 1;
          }
        }
      }
    }

    // 4 + 12 + 24 + 40 + 60 + 84 + 112 = 336 exact combinations!
    expect(totalVerified).toBe(336);
  });
});
