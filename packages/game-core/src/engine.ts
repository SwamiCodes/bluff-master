import {
  ROOM_POLICY_DEFAULTS,
  formatRankQuantity,
  getDefaultDeckCount,
  getMaxPlayCount,
  type CommandAck,
  type DeckCount,
  type PresentationEvent,
  type PublicHistoryEntry,
  type Rank,
  type SeatConnection,
  type VisibleCard,
} from '@free-arena/contracts';
import { createPhysicalDeck, fisherYatesShuffle } from './deck.js';
import { assertCardConservation } from './invariants.js';
import type { RandomSource } from './rng.js';
import type {
  AuthoritativeMatchState,
  AuthoritativeSeat,
  EngineCommand,
  MatchConfig,
  TransitionResult,
} from './types.js';

function isTerminal(state: AuthoritativeMatchState): boolean {
  return (
    state.phase === 'MATCH_FINISHED' ||
    state.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS'
  );
}

function getEligibleSeats(seats: readonly AuthoritativeSeat[]): AuthoritativeSeat[] {
  return seats.filter((s) => s.connection !== 'removed');
}

function findNextEligibleSeatId(
  seats: readonly AuthoritativeSeat[],
  fromSeatId: string,
): string | null {
  const startIdx = seats.findIndex((s) => s.id === fromSeatId);
  if (startIdx < 0) return getEligibleSeats(seats)[0]?.id ?? null;
  for (let offset = 1; offset <= seats.length; offset += 1) {
    const candidate = seats[(startIdx + offset) % seats.length];
    if (candidate && candidate.connection !== 'removed') {
      return candidate.id;
    }
  }
  return null;
}

function appendHistory(
  prev: readonly PublicHistoryEntry[],
  kind: PublicHistoryEntry['kind'],
  summary: string,
  actorName?: string,
): PublicHistoryEntry[] {
  const sequence = prev.length + 1;
  return [
    {
      id: `h-${sequence}-${kind}`,
      sequence,
      kind,
      summary,
      actorName,
    },
    ...prev,
  ];
}

function makeTurnId(roundId: number, stateVersion: number, actorId: string | null): string {
  return `r${roundId}-v${stateVersion}-${actorId ?? 'none'}`;
}

function recordCommandAck(
  prev: Readonly<Record<string, CommandAck>>,
  actionId: string,
  ack: CommandAck,
): Record<string, CommandAck> {
  const entries = Object.entries(prev);
  const trimmed = entries.length >= 128 ? entries.slice(entries.length - 127) : entries;
  return { ...Object.fromEntries(trimmed), [actionId]: ack };
}

function makeReject(
  state: AuthoritativeMatchState,
  actionId: string,
  code: Extract<CommandAck, { ok: false }>['code'],
  message: string,
): TransitionResult {
  return {
    ok: false,
    state,
    ack: { ok: false, actionId, code, message },
    events: [],
  };
}

/**
 * Creates a fresh authoritative Bluff match:
 * - Builds 52-card (1 deck) or 104-card (2 decks) physical deck with unique IDs.
 * - Unbiased Fisher-Yates shuffle via injected RNG.
 * - Randomly selects the first seat (`firstSeatIndex = rng.nextInt(seats.length)`).
 * - Deals clockwise 1 card at a time starting from `firstSeatIndex` until deck is exhausted
 *   (so hand sizes differ by at most 1 card).
 */
export function createMatch(
  config: MatchConfig,
  rng: RandomSource,
  nowMs: number,
): { state: AuthoritativeMatchState; events: readonly PresentationEvent[] } {
  if (config.seats.length < ROOM_POLICY_DEFAULTS.minPlayers || config.seats.length > ROOM_POLICY_DEFAULTS.maxPlayers) {
    throw new Error(`Bluff supports ${ROOM_POLICY_DEFAULTS.minPlayers}-${ROOM_POLICY_DEFAULTS.maxPlayers} players.`);
  }

  const deckCount: DeckCount = config.deckCount ?? getDefaultDeckCount(config.seats.length);
  const turnDurationMs = config.turnDurationMs ?? ROOM_POLICY_DEFAULTS.turnDurationMs;

  const rawDeck = createPhysicalDeck(deckCount, config.matchId);
  const shuffled = fisherYatesShuffle(rawDeck, rng);

  const firstSeatIndex = rng.nextInt(config.seats.length);
  const hands: VisibleCard[][] = config.seats.map(() => []);

  // Deal clockwise one card at a time starting at randomly selected first seat
  for (let i = 0; i < shuffled.length; i += 1) {
    const card = shuffled[i];
    const targetIdx = (firstSeatIndex + i) % config.seats.length;
    if (card) {
      hands[targetIdx]?.push(card);
    }
  }

  const seats: AuthoritativeSeat[] = config.seats.map((seat, idx) => ({
    id: seat.id,
    name: seat.name,
    seatIndex: idx,
    isLocal: seat.isLocal,
    isHost: seat.isHost,
    connection: seat.connection,
    hand: hands[idx] ?? [],
  }));

  const firstSeat = seats[firstSeatIndex] ?? seats[0];
  if (!firstSeat) {
    throw new Error('Failed to select opening seat.');
  }

  const state: AuthoritativeMatchState = {
    matchId: config.matchId,
    stateVersion: 1,
    mode: config.mode,
    roomCode: config.roomCode,
    deckCount,
    phase: 'ROUND_OPEN',
    startedAtMs: nowMs,
    seats,
    activeSeatId: firstSeat.id,
    turnId: makeTurnId(1, 1, firstSeat.id),
    turnDeadlineMs: nowMs + turnDurationMs,
    turnDurationMs,
    roundId: 1,
    lockedRank: null,
    latestClaim: null,
    centerPile: [],
    passedSinceLastPlay: [],
    finalClaimPending: false,
    discardedCards: [],
    retiredRemovalCards: [],
    challengeReveal: null,
    winnerId: null,
    result: null,
    statusMessage: firstSeat.isLocal
      ? 'Your turn · Select cards and choose a rank'
      : `${firstSeat.name} opens the round…`,
    history: [],
    successfulChallenges: 0,
    processedCommands: {},
  };

  assertCardConservation(state);

  const events: PresentationEvent[] = [
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-start-v1`,
      stateVersion: 1,
      type: 'MATCH_STARTED',
      actorId: firstSeat.id,
      summary: 'Match started',
    },
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-deal-v1`,
      stateVersion: 1,
      type: 'DEAL_ACCEPTED',
      actorId: firstSeat.id,
      count: shuffled.length,
      summary: `Dealt ${shuffled.length} cards`,
    },
  ];

  return { state, events };
}

function executePlay(
  state: AuthoritativeMatchState,
  actor: AuthoritativeSeat,
  cardIds: readonly string[],
  claimedRank: Rank,
  actionId: string,
  nowMs: number,
  isAutomatic: boolean,
): TransitionResult {
  const uniqueIds = new Set(cardIds);
  if (uniqueIds.size !== cardIds.length || cardIds.length === 0) {
    return makeReject(state, actionId, 'INVALID_CARDS', 'Select unique cards from your hand.');
  }

  const maxPlay = getMaxPlayCount(state.deckCount);
  if (cardIds.length > maxPlay) {
    return makeReject(
      state,
      actionId,
      'INVALID_CARDS',
      `Maximum ${maxPlay} cards per play for ${state.deckCount} deck(s).`,
    );
  }

  if (state.phase === 'TURN_ACTIVE' && state.lockedRank !== null && claimedRank !== state.lockedRank) {
    return makeReject(
      state,
      actionId,
      'INVALID_RANK',
      `Active round rank is locked to ${state.lockedRank}.`,
    );
  }

  const handMap = new Map(actor.hand.map((c) => [c.id, c]));
  const playedBatch: VisibleCard[] = [];
  for (const id of cardIds) {
    const card = handMap.get(id);
    if (!card) {
      return makeReject(state, actionId, 'INVALID_CARDS', 'Selected card is not in your hand.');
    }
    playedBatch.push(card);
  }

  const remainingHand = actor.hand.filter((c) => !uniqueIds.has(c.id));
  const isFinalPlay = remainingHand.length === 0;
  const nextSeats = state.seats.map((s) =>
    s.id === actor.id ? { ...s, hand: remainingHand } : s,
  );
  const nextPile = [...state.centerPile, ...playedBatch];
  const nextActorId = findNextEligibleSeatId(nextSeats, actor.id);
  const nextActor = nextSeats.find((s) => s.id === nextActorId) ?? null;

  const nextVersion = state.stateVersion + 1;
  const nextPhase = isFinalPlay ? 'FINAL_CLAIM_PENDING' : 'TURN_ACTIVE';
  const claimText = formatRankQuantity(playedBatch.length, claimedRank);

  const historySummary = isAutomatic
    ? `${actor.name} timed out · Auto-played ${claimText}`
    : `${actor.name} claimed ${claimText}${isFinalPlay ? ' (final cards)' : ''}`;

  const ack: CommandAck = { ok: true, actionId, stateVersion: nextVersion };

  const nextState: AuthoritativeMatchState = {
    ...state,
    stateVersion: nextVersion,
    phase: nextPhase,
    seats: nextSeats,
    activeSeatId: nextActorId,
    turnId: makeTurnId(state.roundId, nextVersion, nextActorId),
    turnDeadlineMs: nextActorId ? nowMs + state.turnDurationMs : null,
    lockedRank: claimedRank,
    latestClaim: {
      claimantId: actor.id,
      claimantName: actor.name,
      rank: claimedRank,
      count: playedBatch.length,
      batch: playedBatch,
      isFinalClaim: isFinalPlay,
      isAutomatic,
    },
    centerPile: nextPile,
    passedSinceLastPlay: [],
    finalClaimPending: isFinalPlay,
    challengeReveal: null,
    statusMessage: isFinalPlay
      ? `Final claim (${claimText}) · Waiting for ${nextActor?.name ?? 'next player'} to Call Bluff or Pass`
      : `${actor.name} claimed ${claimText} · ${nextActor?.isLocal ? 'Your turn' : `${nextActor?.name ?? 'Next'}'s turn`}`,
    history: appendHistory(
      state.history,
      isAutomatic ? 'auto_open_play' : 'claim',
      historySummary,
      actor.name,
    ),
    processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
  };

  assertCardConservation(nextState);

  const events: PresentationEvent[] = [
    {
      matchId: nextState.matchId,
      eventId: `${nextState.matchId}-play-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'PLAY_ACCEPTED',
      actorId: actor.id,
      count: playedBatch.length,
      claimedRank,
      summary: historySummary,
    },
  ];

  return { ok: true, state: nextState, ack, events };
}

function confirmWinner(
  state: AuthoritativeMatchState,
  winner: AuthoritativeSeat,
  actionId: string,
  nowMs: number,
  historySummary: string,
  extraEvents: readonly PresentationEvent[],
  nextSeatsOverride?: readonly AuthoritativeSeat[],
  nextPileOverride?: readonly VisibleCard[],
  challengeRevealOverride?: AuthoritativeMatchState['challengeReveal'],
  successfulChallengesOverride?: number,
): TransitionResult {
  const nextVersion = state.stateVersion + 1;
  const ack: CommandAck = { ok: true, actionId, stateVersion: nextVersion };
  const durationSeconds = Math.max(0, Math.round((nowMs - state.startedAtMs) / 1000));

  const nextState: AuthoritativeMatchState = {
    ...state,
    stateVersion: nextVersion,
    phase: 'MATCH_FINISHED',
    seats: nextSeatsOverride ?? state.seats,
    centerPile: nextPileOverride ?? state.centerPile,
    latestClaim: nextPileOverride && nextPileOverride.length === 0 ? null : state.latestClaim,
    lockedRank: nextPileOverride && nextPileOverride.length === 0 ? null : state.lockedRank,
    activeSeatId: null,
    turnId: makeTurnId(state.roundId, nextVersion, null),
    turnDeadlineMs: null,
    finalClaimPending: false,
    challengeReveal: challengeRevealOverride ?? null,
    winnerId: winner.id,
    successfulChallenges: successfulChallengesOverride ?? state.successfulChallenges,
    result: {
      outcome: 'winner',
      winnerId: winner.id,
      winnerName: winner.name,
      durationSeconds,
      successfulChallenges: successfulChallengesOverride ?? state.successfulChallenges,
    },
    statusMessage: winner.isLocal ? 'You win!' : `${winner.name} wins!`,
    history: appendHistory(state.history, 'match_won', historySummary, winner.name),
    processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
  };

  assertCardConservation(nextState);

  const events: PresentationEvent[] = [
    ...extraEvents,
    {
      matchId: nextState.matchId,
      eventId: `${nextState.matchId}-won-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'MATCH_ENDED',
      recipientId: winner.id,
      summary: historySummary,
    },
  ];

  return { ok: true, state: nextState, ack, events };
}

function executePass(
  state: AuthoritativeMatchState,
  actor: AuthoritativeSeat,
  actionId: string,
  nowMs: number,
  isAutomatic: boolean,
): TransitionResult {
  // Final Claim Option A: Pass or Timeout immediately confirms claimant victory
  if (state.phase === 'FINAL_CLAIM_PENDING' && state.latestClaim) {
    const claimant = state.seats.find((s) => s.id === state.latestClaim?.claimantId);
    if (!claimant) {
      return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Final claimant no longer exists.');
    }
    const summary = isAutomatic
      ? `${actor.name} timed out on final claim · ${claimant.name} wins!`
      : `${actor.name} passed on final claim · ${claimant.name} wins!`;
    return confirmWinner(state, claimant, actionId, nowMs, summary, [
      {
        matchId: state.matchId,
        eventId: `${state.matchId}-finalpass-v${state.stateVersion + 1}`,
        stateVersion: state.stateVersion + 1,
        type: isAutomatic ? 'AUTO_ACTION_ACCEPTED' : 'PASS_ACCEPTED',
        actorId: actor.id,
        summary,
      },
    ]);
  }

  // Ordinary active round Pass
  const eligible = getEligibleSeats(state.seats);
  const claimantId = state.latestClaim?.claimantId ?? null;
  const nextPassed = state.passedSinceLastPlay.includes(actor.id)
    ? state.passedSinceLastPlay
    : [...state.passedSinceLastPlay, actor.id];

  const otherEligible = eligible.filter((s) => s.id !== claimantId);
  const allOthersPassed =
    claimantId !== null &&
    otherEligible.length > 0 &&
    otherEligible.every((s) => nextPassed.includes(s.id));

  const nextVersion = state.stateVersion + 1;
  const ack: CommandAck = { ok: true, actionId, stateVersion: nextVersion };

  if (allOthersPassed) {
    // Retire entire center pile face-down; latest claimant opens a fresh round
    const retiredCount = state.centerPile.length;
    const claimantSeat = state.seats.find((s) => s.id === claimantId && s.connection !== 'removed');
    const openerId = claimantSeat?.id ?? findNextEligibleSeatId(state.seats, actor.id);
    const opener = state.seats.find((s) => s.id === openerId) ?? null;
    const nextRound = state.roundId + 1;

    const passEntrySummary = isAutomatic
      ? `${actor.name} timed out · Auto-pass`
      : `${actor.name} passed`;
    const discardSummary = `All others passed · ${retiredCount} cards retired face-down · ${opener?.name ?? 'Next'} opens`;

    const history1 = appendHistory(
      state.history,
      isAutomatic ? 'auto_pass' : 'pass',
      passEntrySummary,
      actor.name,
    );
    const history2 = appendHistory(history1, 'all_pass_discard', discardSummary);

    const nextState: AuthoritativeMatchState = {
      ...state,
      stateVersion: nextVersion,
      phase: 'ROUND_OPEN',
      roundId: nextRound,
      activeSeatId: openerId,
      turnId: makeTurnId(nextRound, nextVersion, openerId),
      turnDeadlineMs: openerId ? nowMs + state.turnDurationMs : null,
      lockedRank: null,
      latestClaim: null,
      centerPile: [],
      discardedCards: [...state.discardedCards, ...state.centerPile],
      passedSinceLastPlay: [],
      finalClaimPending: false,
      challengeReveal: null,
      statusMessage: opener?.isLocal
        ? 'All others passed · Pile retired face-down · Choose a new rank'
        : `All others passed · ${opener?.name ?? 'Next'} opens a new round`,
      history: history2,
      processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
    };

    assertCardConservation(nextState);

    const events: PresentationEvent[] = [
      {
        matchId: nextState.matchId,
        eventId: `${nextState.matchId}-pass-v${nextVersion}`,
        stateVersion: nextVersion,
        type: isAutomatic ? 'AUTO_ACTION_ACCEPTED' : 'PASS_ACCEPTED',
        actorId: actor.id,
        summary: passEntrySummary,
      },
      {
        matchId: nextState.matchId,
        eventId: `${nextState.matchId}-discard-v${nextVersion}`,
        stateVersion: nextVersion,
        type: 'PILE_DISCARDED',
        count: retiredCount,
        summary: discardSummary,
      },
    ];

    return { ok: true, state: nextState, ack, events };
  }

  // Ordinary Pass transferring challenge opportunity to next eligible seat clockwise
  const nextActorId = findNextEligibleSeatId(state.seats, actor.id);
  const nextActor = state.seats.find((s) => s.id === nextActorId) ?? null;
  const summary = isAutomatic ? `${actor.name} timed out · Auto-pass` : `${actor.name} passed`;

  const nextState: AuthoritativeMatchState = {
    ...state,
    stateVersion: nextVersion,
    activeSeatId: nextActorId,
    turnId: makeTurnId(state.roundId, nextVersion, nextActorId),
    turnDeadlineMs: nextActorId ? nowMs + state.turnDurationMs : null,
    passedSinceLastPlay: nextPassed,
    challengeReveal: null,
    statusMessage: `${summary} · ${nextActor?.isLocal ? 'Your turn' : `${nextActor?.name ?? 'Next'}'s turn`}`,
    history: appendHistory(state.history, isAutomatic ? 'auto_pass' : 'pass', summary, actor.name),
    processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
  };

  assertCardConservation(nextState);

  const events: PresentationEvent[] = [
    {
      matchId: nextState.matchId,
      eventId: `${nextState.matchId}-pass-v${nextVersion}`,
      stateVersion: nextVersion,
      type: isAutomatic ? 'AUTO_ACTION_ACCEPTED' : 'PASS_ACCEPTED',
      actorId: actor.id,
      summary,
    },
  ];

  return { ok: true, state: nextState, ack, events };
}

function executeCallBluff(
  state: AuthoritativeMatchState,
  challenger: AuthoritativeSeat,
  actionId: string,
  nowMs: number,
): TransitionResult {
  if (!state.latestClaim || state.latestClaim.claimantId === challenger.id) {
    return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'No eligible claim to challenge.');
  }

  const claim = state.latestClaim;
  const claimant = state.seats.find((s) => s.id === claim.claimantId);
  if (!claimant) {
    return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Claimant seat not found.');
  }

  // Truthful ONLY if every card in the latest claimed batch matches the claimed rank (suits ignored)
  const isTruthful = claim.batch.every((card) => card.rank === claim.rank);
  const isBluff = !isTruthful;
  const challengeWinner = isTruthful ? claimant : challenger;
  const challengeLoser = isTruthful ? challenger : claimant;
  const pileCollector = challengeLoser;
  const collectedCount = state.centerPile.length;

  const nextSeats = state.seats.map((s) =>
    s.id === pileCollector.id ? { ...s, hand: [...s.hand, ...state.centerPile] } : s,
  );

  // Final Claim Option A + Truthful Challenge: challenger collects pile, claimant WINS (no new round!)
  const matchEndsOnTruthfulFinalClaim = state.finalClaimPending && isTruthful;
  const openerSeat = matchEndsOnTruthfulFinalClaim
    ? null
    : (nextSeats.find((s) => s.id === challengeWinner.id && s.connection !== 'removed') ??
      nextSeats.find((s) => s.id === findNextEligibleSeatId(nextSeats, challengeWinner.id)) ??
      null);

  const challengeReveal = {
    challengerId: challenger.id,
    challengerName: challenger.name,
    claimantId: claimant.id,
    claimantName: claimant.name,
    claimedRank: claim.rank,
    claimedCount: claim.count,
    revealedCards: [...claim.batch],
    claimWasTrue: isTruthful,
    isTruthful,
    isBluff,
    challengeWinnerId: challengeWinner.id,
    challengeWinnerName: challengeWinner.name,
    challengeLoserId: challengeLoser.id,
    challengeLoserName: challengeLoser.name,
    pileCollectorId: pileCollector.id,
    collectorId: pileCollector.id,
    collectorName: pileCollector.name,
    pileCountCollected: collectedCount,
    nextRoundOpenerId: openerSeat?.id ?? null,
    nextRoundOpenerName: openerSeat?.name ?? null,
  };

  const nextSuccessfulChallenges = isBluff
    ? state.successfulChallenges + 1
    : state.successfulChallenges;

  const cardWord = collectedCount === 1 ? 'card' : 'cards';
  const revealSummary = isTruthful
    ? `TRUE CLAIM! ${claimant.name} was telling the truth · ${pileCollector.name} takes ${collectedCount} ${cardWord}${openerSeat ? ` · ${openerSeat.name} starts the next round` : ''}`
    : `BLUFF CAUGHT! ${claimant.name} was bluffing · ${pileCollector.name} takes ${collectedCount} ${cardWord}${openerSeat ? ` · ${openerSeat.name} starts the next round` : ''}`;

  const nextVersion = state.stateVersion + 1;
  const baseEvents: PresentationEvent[] = [
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-challenge-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'CHALLENGE_ACCEPTED',
      actorId: challenger.id,
      recipientId: claimant.id,
      claimedRank: claim.rank,
      summary: `BLUFF CALLED! ${challenger.name} challenged ${claimant.name}`,
    },
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-reveal-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'REVEAL_RESOLVED',
      actorId: challenger.id,
      recipientId: claimant.id,
      claimedRank: claim.rank,
      revealedCards: [...claim.batch],
      isTruthful,
      isBluff,
      challengeWinnerId: challengeWinner.id,
      challengeLoserId: challengeLoser.id,
      nextRoundOpenerId: openerSeat?.id ?? null,
      summary: isTruthful ? 'TRUE CLAIM!' : 'BLUFF CAUGHT!',
    },
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-collect-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'PILE_TRANSFERRED',
      actorId: challengeWinner.id,
      recipientId: pileCollector.id,
      count: collectedCount,
      challengeWinnerId: challengeWinner.id,
      challengeLoserId: challengeLoser.id,
      summary: `${pileCollector.name} collects ${collectedCount} ${cardWord}`,
    },
  ];

  // Final Claim Option A + Truthful Challenge: challenger collects pile, claimant WINS!
  if (matchEndsOnTruthfulFinalClaim) {
    const winSummary = `${revealSummary} · ${claimant.name} wins!`;
    return confirmWinner(
      state,
      claimant,
      actionId,
      nowMs,
      winSummary,
      baseEvents,
      nextSeats,
      [],
      challengeReveal,
      nextSuccessfulChallenges,
    );
  }

  // Otherwise: CHALLENGE WINNER starts a fresh opening round (including Final Claim + False Challenge!)
  const nextRound = state.roundId + 1;
  const ack: CommandAck = { ok: true, actionId, stateVersion: nextVersion };
  const nextOpenerId = openerSeat?.id ?? null;

  const nextState: AuthoritativeMatchState = {
    ...state,
    stateVersion: nextVersion,
    phase: 'ROUND_OPEN',
    roundId: nextRound,
    seats: nextSeats,
    activeSeatId: nextOpenerId,
    turnId: makeTurnId(nextRound, nextVersion, nextOpenerId),
    turnDeadlineMs: nextOpenerId ? nowMs + state.turnDurationMs : null,
    lockedRank: null,
    latestClaim: null,
    centerPile: [],
    passedSinceLastPlay: [],
    finalClaimPending: false,
    challengeReveal,
    successfulChallenges: nextSuccessfulChallenges,
    statusMessage: revealSummary,
    history: appendHistory(
      state.history,
      isTruthful ? 'challenge_true' : 'challenge_false',
      revealSummary,
      challenger.name,
    ),
    processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
  };

  assertCardConservation(nextState);

  const events: PresentationEvent[] = [
    ...baseEvents,
    {
      matchId: state.matchId,
      eventId: `${state.matchId}-round-v${nextVersion}`,
      stateVersion: nextVersion,
      type: 'ROUND_STARTED',
      actorId: nextOpenerId ?? undefined,
      challengeWinnerId: challengeWinner.id,
      challengeLoserId: challengeLoser.id,
      nextRoundOpenerId: nextOpenerId,
      summary: openerSeat ? `NEW ROUND · ${openerSeat.name} opens` : 'NEW ROUND',
    },
  ];

  return { ok: true, state: nextState, ack, events };
}

/**
 * Validates and atomically applies a player command (human or CPU) under strict deadline & idempotency rules.
 */
export function applyCommand(
  state: AuthoritativeMatchState,
  command: EngineCommand,
  nowMs: number,
): TransitionResult {
  // 1. Idempotent duplicate command protection
  const cachedAck = state.processedCommands[command.actionId];
  if (cachedAck) {
    return { ok: cachedAck.ok, state, ack: cachedAck, events: [] };
  }

  // 2. Match ID validation
  if (command.matchId !== undefined && command.matchId !== state.matchId) {
    return makeReject(state, command.actionId, 'STALE_VERSION', 'Command belongs to another match.');
  }

  // 3. Terminal phase guard
  if (isTerminal(state)) {
    return makeReject(state, command.actionId, 'ACTION_UNAVAILABLE', 'Match has already ended.');
  }

  // 4. Strict authoritative deadline check (no network grace period)
  if (state.turnDeadlineMs !== null && nowMs >= state.turnDeadlineMs) {
    return makeReject(
      state,
      command.actionId,
      'OUT_OF_TURN',
      'Turn deadline expired before command was processed.',
    );
  }

  // 5. Turn ID & stateVersion validation
  if (command.turnId !== undefined && command.turnId !== state.turnId) {
    return makeReject(state, command.actionId, 'STALE_VERSION', 'Turn has already advanced.');
  }
  if (command.expectedVersion !== state.stateVersion) {
    return makeReject(
      state,
      command.actionId,
      'STALE_VERSION',
      'Match state changed before command was processed.',
    );
  }

  // 6. Active eligible actor check
  const actor = state.seats.find((s) => s.id === command.actorId);
  if (!actor || actor.connection === 'removed' || state.activeSeatId !== actor.id) {
    return makeReject(state, command.actionId, 'OUT_OF_TURN', 'It is not your turn.');
  }

  if (command.type === 'PLAY_CARDS') {
    if (state.phase !== 'ROUND_OPEN' && state.phase !== 'TURN_ACTIVE') {
      return makeReject(
        state,
        command.actionId,
        'ACTION_UNAVAILABLE',
        'Playing cards is not available during this phase.',
      );
    }
    return executePlay(
      state,
      actor,
      command.cardIds,
      command.claimedRank,
      command.actionId,
      nowMs,
      false,
    );
  }

  if (command.type === 'PASS') {
    if (state.phase !== 'TURN_ACTIVE' && state.phase !== 'FINAL_CLAIM_PENDING') {
      return makeReject(state, command.actionId, 'ACTION_UNAVAILABLE', 'Cannot pass on an opening turn.');
    }
    return executePass(state, actor, command.actionId, nowMs, false);
  }

  // CALL_BLUFF
  if (state.phase !== 'TURN_ACTIVE' && state.phase !== 'FINAL_CLAIM_PENDING') {
    return makeReject(
      state,
      command.actionId,
      'ACTION_UNAVAILABLE',
      'Call Bluff is not available right now.',
    );
  }
  return executeCallBluff(state, actor, command.actionId, nowMs);
}

/**
 * Resolves strict 30s turn timeout exactly once when `nowMs >= state.turnDeadlineMs`.
 * - Opening turn: randomly selects 1 truthful card via injected RNG and plays it.
 * - Active turn: Auto Pass (triggering all-pass discard if applicable).
 * - Final response: Auto Pass and confirm claimant victory.
 */
export function applyTimeout(
  state: AuthoritativeMatchState,
  nowMs: number,
  rng: RandomSource,
): TransitionResult {
  const actionId = `timeout-${state.turnId}`;
  if (isTerminal(state) || state.turnDeadlineMs === null || nowMs < state.turnDeadlineMs) {
    return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Turn deadline has not expired.');
  }

  const actor = state.seats.find((s) => s.id === state.activeSeatId);
  if (!actor || actor.connection === 'removed') {
    return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'No active eligible player.');
  }

  if (state.phase === 'ROUND_OPEN') {
    if (actor.hand.length === 0) {
      return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Opening player has no cards.');
    }
    const chosenIdx = rng.nextInt(actor.hand.length);
    const chosenCard = actor.hand[chosenIdx] ?? actor.hand[0];
    if (!chosenCard) {
      return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Opening player has no cards.');
    }
    return executePlay(state, actor, [chosenCard.id], chosenCard.rank, actionId, nowMs, true);
  }

  if (state.phase === 'TURN_ACTIVE' || state.phase === 'FINAL_CLAIM_PENDING') {
    return executePass(state, actor, actionId, nowMs, true);
  }

  return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Timeout not applicable in current phase.');
}

/**
 * Updates temporary connection status ('reconnecting' / 'disconnected' / 'connected')
 * without discarding cards or transferring final-responder rights.
 */
export function applyPlayerConnectionChange(
  state: AuthoritativeMatchState,
  seatId: string,
  connection: Exclude<SeatConnection, 'removed'>,
): AuthoritativeMatchState {
  if (isTerminal(state)) return state;
  const seat = state.seats.find((s) => s.id === seatId);
  if (!seat || seat.connection === 'removed' || seat.connection === connection) return state;

  return {
    ...state,
    stateVersion: state.stateVersion + 1,
    seats: state.seats.map((s) => (s.id === seatId ? { ...s, connection } : s)),
  };
}

/**
 * Permanent player removal (explicit leave or expired 30s reconnect grace).
 * Transition precedence (GAME-RULES.md §16):
 * 1. Already confirmed terminal match remains final (no-op).
 * 2. Retires removed player's hand face-down.
 * 3. If fewer than 2 eligible players remain -> neutral termination (takes precedence over everything).
 * 4. If removed seat was the final responder -> resolves as Auto Pass (claimant wins).
 * 5. If removed seat was the latest claimant -> retires pending pile face-down, next eligible opens.
 * 6. If removed seat was active turn -> advances clockwise to next eligible seat.
 */
export function applyPlayerRemoval(
  state: AuthoritativeMatchState,
  seatId: string,
  nowMs: number,
): TransitionResult {
  const actionId = `remove-${seatId}-v${state.stateVersion}`;
  if (isTerminal(state)) {
    return {
      ok: true,
      state,
      ack: { ok: true, actionId, stateVersion: state.stateVersion },
      events: [],
    };
  }

  const target = state.seats.find((s) => s.id === seatId);
  if (!target || target.connection === 'removed') {
    return makeReject(state, actionId, 'ACTION_UNAVAILABLE', 'Seat is already removed or missing.');
  }

  const retiredHand = target.hand;
  const nextSeats = state.seats.map((s) =>
    s.id === seatId ? { ...s, connection: 'removed' as const, hand: [] as readonly VisibleCard[] } : s,
  );
  const nextRetiredRemoval = [...state.retiredRemovalCards, ...retiredHand];
  const remainingEligible = getEligibleSeats(nextSeats);
  const nextVersion = state.stateVersion + 1;
  const ack: CommandAck = { ok: true, actionId, stateVersion: nextVersion };

  // Precedence 1: Fewer than 2 eligible players -> neutral termination without winner
  if (remainingEligible.length < 2) {
    const durationSeconds = Math.max(0, Math.round((nowMs - state.startedAtMs) / 1000));
    const summary = `${target.name} left · Match ended — not enough players`;
    const nextState: AuthoritativeMatchState = {
      ...state,
      stateVersion: nextVersion,
      phase: 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS',
      seats: nextSeats,
      activeSeatId: null,
      turnId: makeTurnId(state.roundId, nextVersion, null),
      turnDeadlineMs: null,
      lockedRank: null,
      latestClaim: null,
      centerPile: [],
      discardedCards: [...state.discardedCards, ...state.centerPile],
      retiredRemovalCards: nextRetiredRemoval,
      passedSinceLastPlay: [],
      finalClaimPending: false,
      challengeReveal: null,
      winnerId: null,
      result: {
        outcome: 'insufficient_players',
        winnerId: null,
        winnerName: null,
        durationSeconds,
        successfulChallenges: state.successfulChallenges,
      },
      statusMessage: 'Match ended — not enough players',
      history: appendHistory(
        appendHistory(state.history, 'player_removed', `${target.name} left the match`, target.name),
        'match_terminated',
        summary,
      ),
      processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
    };

    assertCardConservation(nextState);
    return {
      ok: true,
      state: nextState,
      ack,
      events: [
        {
          matchId: nextState.matchId,
          eventId: `${nextState.matchId}-term-v${nextVersion}`,
          stateVersion: nextVersion,
          type: 'MATCH_ENDED',
          summary,
        },
      ],
    };
  }

  // Precedence 2: Removed seat is the sole final responder -> Auto Pass -> claimant wins
  if (state.phase === 'FINAL_CLAIM_PENDING' && state.activeSeatId === seatId && state.latestClaim) {
    const claimant = nextSeats.find((s) => s.id === state.latestClaim?.claimantId);
    if (claimant && claimant.connection !== 'removed') {
      const updatedState: AuthoritativeMatchState = {
        ...state,
        seats: nextSeats,
        retiredRemovalCards: nextRetiredRemoval,
        history: appendHistory(
          state.history,
          'player_removed',
          `${target.name} left during final response`,
          target.name,
        ),
      };
      return confirmWinner(
        updatedState,
        claimant,
        actionId,
        nowMs,
        `${target.name} left (Auto Pass) · ${claimant.name} wins!`,
        [],
      );
    }
  }

  // Precedence 3: Removed seat is the latest claimant -> retire pending pile face-down, next eligible opens
  if (state.latestClaim?.claimantId === seatId) {
    const openerId = findNextEligibleSeatId(nextSeats, seatId);
    const opener = nextSeats.find((s) => s.id === openerId) ?? null;
    const nextRound = state.roundId + 1;
    const pileRetired = state.centerPile.length;
    const summary = `${target.name} left · Pending pile (${pileRetired}) retired face-down · ${opener?.name ?? 'Next'} opens`;

    const nextState: AuthoritativeMatchState = {
      ...state,
      stateVersion: nextVersion,
      phase: 'ROUND_OPEN',
      roundId: nextRound,
      seats: nextSeats,
      activeSeatId: openerId,
      turnId: makeTurnId(nextRound, nextVersion, openerId),
      turnDeadlineMs: openerId ? nowMs + state.turnDurationMs : null,
      lockedRank: null,
      latestClaim: null,
      centerPile: [],
      discardedCards: [...state.discardedCards, ...state.centerPile],
      retiredRemovalCards: nextRetiredRemoval,
      passedSinceLastPlay: [],
      finalClaimPending: false,
      challengeReveal: null,
      statusMessage: summary,
      history: appendHistory(state.history, 'player_removed', summary, target.name),
      processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
    };

    assertCardConservation(nextState);
    return {
      ok: true,
      state: nextState,
      ack,
      events:
        pileRetired > 0
          ? [
              {
                matchId: nextState.matchId,
                eventId: `${nextState.matchId}-remdiscard-v${nextVersion}`,
                stateVersion: nextVersion,
                type: 'PILE_DISCARDED',
                count: pileRetired,
                summary,
              },
            ]
          : [],
    };
  }

  // Precedence 4: Active non-claimant seat or inactive seat removed
  const nextActiveId =
    state.activeSeatId === seatId ? findNextEligibleSeatId(nextSeats, seatId) : state.activeSeatId;
  const nextActive = nextSeats.find((s) => s.id === nextActiveId) ?? null;
  const summary = `${target.name} left · Hand retired face-down`;

  const nextState: AuthoritativeMatchState = {
    ...state,
    stateVersion: nextVersion,
    seats: nextSeats,
    activeSeatId: nextActiveId,
    turnId: makeTurnId(state.roundId, nextVersion, nextActiveId),
    turnDeadlineMs:
      state.activeSeatId === seatId && nextActiveId
        ? nowMs + state.turnDurationMs
        : state.turnDeadlineMs,
    retiredRemovalCards: nextRetiredRemoval,
    passedSinceLastPlay: state.passedSinceLastPlay.filter((id) => id !== seatId),
    statusMessage: `${summary} · ${nextActive?.isLocal ? 'Your turn' : `${nextActive?.name ?? 'Next'}'s turn`}`,
    history: appendHistory(state.history, 'player_removed', summary, target.name),
    processedCommands: recordCommandAck(state.processedCommands, actionId, ack),
  };

  assertCardConservation(nextState);
  return { ok: true, state: nextState, ack, events: [] };
}
