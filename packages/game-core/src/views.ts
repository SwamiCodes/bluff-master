import {
  getMaxPlayCount,
  type LegalActionSet,
  type SanitizedMatchView,
} from '@free-arena/contracts';
import type { AuthoritativeMatchState } from './types.js';

/**
 * Projects a strictly sanitized per-player view from authoritative engine state.
 * - Includes ONLY `viewerId`'s own hand.
 * - Never includes other players' hidden cards, unrevealed center-pile faces, or retired card identities.
 */
export function projectSanitizedView(
  state: AuthoritativeMatchState,
  viewerId: string,
  nowMs: number,
): SanitizedMatchView {
  const viewerSeat = state.seats.find((s) => s.id === viewerId);
  const isViewerTurn = state.activeSeatId === viewerId && viewerSeat?.connection !== 'removed';
  const maxPlayCount = getMaxPlayCount(state.deckCount);

  const isFinalResponse = state.phase === 'FINAL_CLAIM_PENDING' && isViewerTurn;
  const canPlay =
    isViewerTurn &&
    (state.phase === 'ROUND_OPEN' || state.phase === 'TURN_ACTIVE') &&
    (viewerSeat?.hand.length ?? 0) > 0;
  const canChooseOpeningRank = isViewerTurn && state.phase === 'ROUND_OPEN';
  const canCallBluff =
    isViewerTurn &&
    (state.phase === 'TURN_ACTIVE' || state.phase === 'FINAL_CLAIM_PENDING') &&
    state.latestClaim !== null &&
    state.latestClaim.claimantId !== viewerId;
  const canPass =
    isViewerTurn && (state.phase === 'TURN_ACTIVE' || state.phase === 'FINAL_CLAIM_PENDING');

  const legalActions: LegalActionSet = {
    canPlay,
    canChooseOpeningRank,
    lockedRank: state.lockedRank,
    maxPlayCount,
    canCallBluff,
    canPass,
    isFinalResponse,
  };

  const remainingMs =
    state.turnDeadlineMs !== null ? Math.max(0, state.turnDeadlineMs - nowMs) : 0;

  // Personalize status message for this specific viewer (online & offline safe)
  let personalizedStatus = state.statusMessage;
  if (state.challengeReveal && state.phase === 'ROUND_OPEN') {
    const rev = state.challengeReveal;
    const cardWord = rev.pileCountCollected === 1 ? 'card' : 'cards';
    const turnCue =
      rev.nextRoundOpenerId === viewerId
        ? 'YOUR TURN'
        : rev.nextRoundOpenerName
          ? `${rev.nextRoundOpenerName}'s TURN`
          : 'Next round';
    personalizedStatus = `${rev.isTruthful ? 'TRUE CLAIM!' : 'BLUFF CAUGHT!'} · ${rev.collectorName} takes ${rev.pileCountCollected} ${cardWord} · ${turnCue}`;
  } else if (state.phase === 'MATCH_FINISHED' && state.result?.winnerId) {
    personalizedStatus =
      state.result.winnerId === viewerId
        ? 'You win!'
        : `${state.result.winnerName ?? 'Player'} wins!`;
  }

  return {
    matchId: state.matchId,
    stateVersion: state.stateVersion,
    mode: state.mode,
    isMock: false,
    roomCode: state.roomCode,
    deckCount: state.deckCount,
    phase: state.phase,
    connectionStatus: state.mode === 'cpu' ? 'offline_ready' : 'connected',
    reconnectRemainingMs: null,
    localPlayerId: viewerId,
    activeSeatId: state.activeSeatId,
    seats: state.seats.map((s) => ({
      id: s.id,
      name: s.name,
      seatIndex: s.seatIndex,
      cardCount: s.hand.length,
      isLocal: s.id === viewerId,
      isHost: s.isHost,
      isActiveTurn: s.id === state.activeSeatId,
      isProvisionalWinner: state.finalClaimPending && state.latestClaim?.claimantId === s.id,
      connection: s.connection,
    })),
    localHand: viewerSeat ? [...viewerSeat.hand] : [],
    pileCount: state.centerPile.length,
    retiredCount: state.discardedCards.length + state.retiredRemovalCards.length,
    activeRank: state.lockedRank,
    latestClaim: state.latestClaim
      ? {
          claimantId: state.latestClaim.claimantId,
          claimantName: state.latestClaim.claimantName,
          rank: state.latestClaim.rank,
          count: state.latestClaim.count,
          isFinalClaim: state.latestClaim.isFinalClaim,
          isAutomatic: state.latestClaim.isAutomatic,
        }
      : null,
    challengeReveal: state.challengeReveal,
    legalActions,
    turnDeadline:
      state.activeSeatId && state.turnDeadlineMs !== null
        ? {
            actorId: state.activeSeatId,
            durationMs: state.turnDurationMs,
            remainingMs,
            deadlineEpochMs: state.turnDeadlineMs,
            isPaused: false,
          }
        : null,
    statusMessage: personalizedStatus,
    history: [...state.history],
    result: state.result,
  };
}
