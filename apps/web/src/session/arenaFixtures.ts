import {
  SanitizedMatchViewSchema,
  getDefaultDeckCount,
  getMaxPlayCount,
  type DeckCount,
  type PublicSeatView,
  type SanitizedMatchView,
} from '@free-arena/contracts';
import { createDeckInstances } from '../features/cards';

export type ArenaScenarioId =
  | 'opening'
  | 'active'
  | 'waiting'
  | 'final_option_a'
  | 'reconnecting'
  | 'reveal_false'
  | 'large_pile'
  | 'long_names';

export const ARENA_HAND_SIZE_PRESETS = [0, 1, 2, 5, 8, 13, 17, 26, 39, 52, 78, 104] as const;
export const ARENA_PLAYER_COUNTS = [2, 3, 4, 5, 6, 7, 8] as const;

const STANDARD_NAMES = ['You', 'Alex', 'Sam', 'Dev', 'Maya', 'Riya', 'Noah', 'Zara'];
const LONG_NAMES = [
  'You',
  'AlexanderTheGreat99',
  'SamanthaVictoria',
  'DevendraPrakash',
  'MayaLinChampionship',
  'RiyaChakraborty',
  'NoahMontgomery',
  'ZaraAlMansoor',
];

export interface DynamicArenaParams {
  playerCount: number;
  handSize: number;
  scenario: ArenaScenarioId;
}

/**
 * Generates a validated, privacy-safe SanitizedMatchView for any M2 review combination:
 * 2-8 seats, 0-104 cards, and all required gameplay/error scenarios.
 */
export function buildDynamicArenaView(params: DynamicArenaParams): SanitizedMatchView {
  const playerCount = Math.max(2, Math.min(8, Math.round(params.playerCount)));
  const handSize = Math.max(0, Math.min(104, Math.round(params.handSize)));
  const deckCount: DeckCount =
    handSize > 52 ? 2 : getDefaultDeckCount(playerCount);
  const maxPlayCount = getMaxPlayCount(deckCount);

  const allCards = createDeckInstances(deckCount, 'm2');
  const localHand = allCards.slice(0, handSize);

  const names = params.scenario === 'long_names' ? LONG_NAMES : STANDARD_NAMES;
  const isWaiting = params.scenario === 'waiting';
  const isFinal = params.scenario === 'final_option_a';
  const isReconnecting = params.scenario === 'reconnecting';
  const isReveal = params.scenario === 'reveal_false';
  const isOpening = params.scenario === 'opening';
  const isLargePile = params.scenario === 'large_pile';

  const activeSeatIdx = isReveal ? null : isWaiting ? 1 : 0;
  const provisionalWinnerIdx = isFinal ? playerCount - 1 : -1;

  const seats: PublicSeatView[] = Array.from({ length: playerCount }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: names[idx] ?? `Player ${idx + 1}`,
    seatIndex: idx,
    cardCount:
      idx === 0
        ? localHand.length
        : idx === provisionalWinnerIdx
          ? 0
          : Math.max(3, 13 - (idx % 5)),
    isLocal: idx === 0,
    isHost: idx === 0,
    isActiveTurn: activeSeatIdx === idx,
    isProvisionalWinner: idx === provisionalWinnerIdx,
    connection:
      idx === 0
        ? 'connected'
        : isReconnecting && idx === 1
          ? 'reconnecting'
          : idx === playerCount - 1 && playerCount >= 7
            ? 'cpu'
            : 'connected',
  }));

  const latestClaimant = seats[playerCount - 1] ?? seats[1] ?? { id: 'p2', name: 'Alex' };
  const pileCount = isOpening ? 0 : isLargePile ? 42 : isFinal ? 18 : 14;
  const activeRank = isOpening ? null : isFinal ? 'A' : 'K';

  return SanitizedMatchViewSchema.parse({
    matchId: `m2-${params.scenario}-${playerCount}p-${handSize}c`,
    stateVersion: 12,
    mode: 'online',
    isMock: true,
    mockScenarioLabel: `M2 · ${params.scenario} (${playerCount}P / ${handSize}C)`,
    roomCode: 'A7K29X',
    deckCount,
    phase: isOpening
      ? 'ROUND_OPEN'
      : isFinal
        ? 'FINAL_CLAIM_PENDING'
        : isReveal
          ? 'CHALLENGE_REVEAL'
          : 'TURN_ACTIVE',
    connectionStatus: isReconnecting ? 'reconnecting' : 'connected',
    reconnectRemainingMs: isReconnecting ? 24_000 : null,
    localPlayerId: 'p1',
    activeSeatId: activeSeatIdx === null ? null : `p${activeSeatIdx + 1}`,
    seats,
    localHand,
    pileCount,
    retiredCount: isLargePile ? 8 : 0,
    activeRank,
    latestClaim: isOpening
      ? null
      : {
          claimantId: latestClaimant.id,
          claimantName: latestClaimant.name,
          rank: activeRank ?? 'K',
          count: isFinal ? 1 : 2,
          isFinalClaim: isFinal,
        },
    challengeReveal: isReveal
      ? {
          challengerId: 'p1',
          challengerName: 'You',
          claimantId: latestClaimant.id,
          claimantName: latestClaimant.name,
          claimedRank: 'K',
          claimedCount: 2,
          revealedCards: [
            { id: 'rev-qc', rank: 'Q', suit: 'clubs' },
            { id: 'rev-qd', rank: 'Q', suit: 'diamonds' },
          ],
          claimWasTrue: false,
          isTruthful: false,
          isBluff: true,
          challengeWinnerId: 'p1',
          challengeWinnerName: 'You',
          challengeLoserId: latestClaimant.id,
          challengeLoserName: latestClaimant.name,
          pileCollectorId: latestClaimant.id,
          collectorId: latestClaimant.id,
          collectorName: latestClaimant.name,
          pileCountCollected: 14,
          nextRoundOpenerId: 'p1',
          nextRoundOpenerName: 'You',
        }
      : null,
    legalActions: {
      canPlay: !isWaiting && !isFinal && !isReconnecting && !isReveal,
      canChooseOpeningRank: isOpening,
      lockedRank: activeRank,
      maxPlayCount,
      canCallBluff: !isOpening && !isWaiting && !isReconnecting && !isReveal,
      canPass: !isOpening && !isWaiting && !isReconnecting && !isReveal,
      isFinalResponse: isFinal,
    },
    turnDeadline: isReveal
      ? null
      : {
          actorId: activeSeatIdx === null ? 'p1' : `p${activeSeatIdx + 1}`,
          durationMs: 30_000,
          remainingMs: isFinal ? 4_000 : 24_000,
          deadlineEpochMs: null,
          isPaused: false,
        },
    statusMessage: isOpening
      ? 'Your turn · Select cards and choose any rank'
      : isFinal
        ? 'Final claim — Call Bluff or Pass'
        : isWaiting
          ? `Waiting for ${seats[1]?.name ?? 'Alex'}…`
          : isReconnecting
            ? 'Connection lost · Reconnecting…'
            : isReveal
              ? `Bluff caught! ${latestClaimant.name} collects 14 cards`
              : isLargePile
                ? 'Current rank: King · 42 cards in center pile'
                : `Current rank: King · ${latestClaimant.name} claimed 2 Kings`,
    history: isOpening
      ? []
      : [
          {
            id: 'h1',
            sequence: 1,
            kind: 'claim',
            actorName: latestClaimant.name,
            summary: `${latestClaimant.name} claimed ${isFinal ? '1 Ace (final)' : '2 Kings'}`,
          },
        ],
    result: null,
  });
}
