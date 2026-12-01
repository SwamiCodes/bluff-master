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
    statusMessage: state.statusMessage,
    history: [...state.history],
    result: state.result,
  };
}
