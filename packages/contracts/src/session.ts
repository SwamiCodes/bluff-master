import { z } from 'zod';
import { DeckCountSchema, RankSchema, VisibleCardSchema } from './cards.js';

export const SessionModeSchema = z.enum(['cpu', 'online']);
export type SessionMode = z.infer<typeof SessionModeSchema>;

export const CpuDifficultySchema = z.enum(['easy', 'medium', 'hard']);
export type CpuDifficulty = z.infer<typeof CpuDifficultySchema>;

export const ConnectionStatusSchema = z.enum([
  'connected',
  'connecting',
  'reconnecting',
  'disconnected',
  'offline_ready',
  'room_lost',
]);
export type ConnectionStatus = z.infer<typeof ConnectionStatusSchema>;

export const SeatConnectionSchema = z.enum([
  'connected',
  'reconnecting',
  'disconnected',
  'removed',
  'cpu',
]);
export type SeatConnection = z.infer<typeof SeatConnectionSchema>;

export const MatchPhaseSchema = z.enum([
  'LOBBY',
  'COUNTDOWN',
  'SHUFFLE_AND_DEAL',
  'ROUND_OPEN',
  'TURN_ACTIVE',
  'CHALLENGE_REVEAL',
  'PILE_COLLECTION',
  'ALL_PASS_RESET',
  'FINAL_CLAIM_PENDING',
  'MATCH_FINISHED',
  'MATCH_TERMINATED_INSUFFICIENT_PLAYERS',
]);
export type MatchPhase = z.infer<typeof MatchPhaseSchema>;

/**
 * Public seat view: strictly excludes private card faces.
 */
export const PublicSeatViewSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  seatIndex: z.number().int().min(0).max(7),
  cardCount: z.number().int().min(0),
  isLocal: z.boolean(),
  isHost: z.boolean(),
  isActiveTurn: z.boolean(),
  isProvisionalWinner: z.boolean(),
  connection: SeatConnectionSchema,
});
export type PublicSeatView = z.infer<typeof PublicSeatViewSchema>;

export const LatestClaimViewSchema = z.object({
  claimantId: z.string().min(1),
  claimantName: z.string().min(1),
  rank: RankSchema,
  count: z.number().int().min(1).max(8),
  isFinalClaim: z.boolean(),
  isAutomatic: z.boolean().optional(),
});
export type LatestClaimView = z.infer<typeof LatestClaimViewSchema>;

/**
 * Authorized reveal payload for the challenged latest batch ONLY.
 * Explicitly separates truthfulness, winner/loser, pile collector, and next round opener
 * (New_Game_rules.md v1.2: Challenge Winner = Next Round Opener).
 */
export const ChallengeRevealViewSchema = z.object({
  challengerId: z.string().min(1),
  challengerName: z.string().min(1),
  claimantId: z.string().min(1),
  claimantName: z.string().min(1),
  claimedRank: RankSchema,
  claimedCount: z.number().int().min(1).max(8),
  revealedCards: z.array(VisibleCardSchema).min(1).max(8),
  claimWasTrue: z.boolean(),
  isTruthful: z.boolean(),
  isBluff: z.boolean(),
  challengeWinnerId: z.string().min(1),
  challengeWinnerName: z.string().min(1),
  challengeLoserId: z.string().min(1),
  challengeLoserName: z.string().min(1),
  pileCollectorId: z.string().min(1),
  collectorId: z.string().min(1),
  collectorName: z.string().min(1),
  pileCountCollected: z.number().int().min(1),
  nextRoundOpenerId: z.string().min(1).nullable(),
  nextRoundOpenerName: z.string().min(1).nullable(),
});
export type ChallengeRevealView = z.infer<typeof ChallengeRevealViewSchema>;

export const PublicHistoryEntrySchema = z.object({
  id: z.string().min(1),
  sequence: z.number().int().min(0),
  kind: z.enum([
    'claim',
    'pass',
    'auto_pass',
    'auto_open_play',
    'challenge_true',
    'challenge_false',
    'all_pass_discard',
    'player_removed',
    'match_won',
    'match_terminated',
  ]),
  summary: z.string().min(1),
  actorName: z.string().optional(),
});
export type PublicHistoryEntry = z.infer<typeof PublicHistoryEntrySchema>;

export const LegalActionSetSchema = z.object({
  canPlay: z.boolean(),
  canChooseOpeningRank: z.boolean(),
  lockedRank: RankSchema.nullable(),
  maxPlayCount: z.union([z.literal(4), z.literal(8)]),
  canCallBluff: z.boolean(),
  canPass: z.boolean(),
  isFinalResponse: z.boolean(),
});
export type LegalActionSet = z.infer<typeof LegalActionSetSchema>;

export const TurnDeadlineSchema = z.object({
  actorId: z.string().min(1),
  durationMs: z.number().int().positive(),
  remainingMs: z.number().int().min(0),
  deadlineEpochMs: z.number().int().positive().nullable(),
  isPaused: z.boolean(),
});
export type TurnDeadline = z.infer<typeof TurnDeadlineSchema>;

export const MatchResultViewSchema = z.object({
  outcome: z.enum(['winner', 'insufficient_players']),
  winnerId: z.string().nullable(),
  winnerName: z.string().nullable(),
  durationSeconds: z.number().int().min(0).optional(),
  successfulChallenges: z.number().int().min(0).optional(),
});
export type MatchResultView = z.infer<typeof MatchResultViewSchema>;

/**
 * Sanitized per-player view contract shared across mock, local CPU, and online adapters.
 * Never includes opponents' private cards or unrevealed pile faces.
 */
export const SanitizedMatchViewSchema = z.object({
  matchId: z.string().min(1),
  stateVersion: z.number().int().min(0),
  mode: SessionModeSchema,
  isMock: z.boolean(),
  mockScenarioLabel: z.string().optional(),
  roomCode: z.string().length(6).nullable(),
  deckCount: DeckCountSchema,
  phase: MatchPhaseSchema,
  connectionStatus: ConnectionStatusSchema,
  reconnectRemainingMs: z.number().int().min(0).nullable(),
  localPlayerId: z.string().min(1),
  activeSeatId: z.string().nullable(),
  seats: z.array(PublicSeatViewSchema).min(2).max(8),
  localHand: z.array(VisibleCardSchema),
  pileCount: z.number().int().min(0),
  retiredCount: z.number().int().min(0),
  activeRank: RankSchema.nullable(),
  latestClaim: LatestClaimViewSchema.nullable(),
  challengeReveal: ChallengeRevealViewSchema.nullable(),
  legalActions: LegalActionSetSchema,
  turnDeadline: TurnDeadlineSchema.nullable(),
  statusMessage: z.string(),
  history: z.array(PublicHistoryEntrySchema),
  result: MatchResultViewSchema.nullable(),
});
export type SanitizedMatchView = z.infer<typeof SanitizedMatchViewSchema>;

/**
 * Discriminated union of client-submitted gameplay commands.
 */
export const GameCommandSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('PLAY_CARDS'),
    cardIds: z.array(z.string().min(1)).min(1).max(8),
    claimedRank: RankSchema,
    actionId: z.string().min(1),
    expectedVersion: z.number().int().min(0),
    turnId: z.string().min(1).optional(),
  }),
  z.object({
    type: z.literal('CALL_BLUFF'),
    actionId: z.string().min(1),
    expectedVersion: z.number().int().min(0),
    turnId: z.string().min(1).optional(),
  }),
  z.object({
    type: z.literal('PASS'),
    actionId: z.string().min(1),
    expectedVersion: z.number().int().min(0),
    turnId: z.string().min(1).optional(),
  }),
]);
export type GameCommand = z.infer<typeof GameCommandSchema>;

/**
 * Approved private-room policy constants for M7 multiplayer integration (GAME-RULES.md §16).
 */
export const ROOM_POLICY_DEFAULTS = {
  minPlayers: 2,
  maxPlayers: 8,
  turnDurationMs: 30_000,
  reconnectGraceMs: 30_000,
  finishedRoomTtlMs: 2 * 60 * 60 * 1000,
  abandonedRoomTtlMs: 2 * 60 * 60 * 1000,
  allowMidMatchJoin: false,
  hostMigration: 'clockwise_next_connected' as const,
  deleteEmptyRoomImmediately: true,
  rematchReturnsToLobby: true,
} as const;

export const CommandAckSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    actionId: z.string().min(1),
    stateVersion: z.number().int().min(0),
  }),
  z.object({
    ok: z.literal(false),
    actionId: z.string().min(1),
    code: z.enum([
      'STALE_VERSION',
      'OUT_OF_TURN',
      'INVALID_CARDS',
      'INVALID_RANK',
      'ACTION_UNAVAILABLE',
      'DISCONNECTED',
      'MOCK_REJECTED',
    ]),
    message: z.string().min(1),
  }),
]);
export type CommandAck = z.infer<typeof CommandAckSchema>;

/**
 * Presentation event envelope aligned with ANIMATIONS.md Section 12.
 */
export const PresentationEventTypeSchema = z.enum([
  'MATCH_STARTED',
  'DEAL_ACCEPTED',
  'TURN_CHANGED',
  'PLAY_ACCEPTED',
  'PASS_ACCEPTED',
  'AUTO_ACTION_ACCEPTED',
  'CHALLENGE_ACCEPTED',
  'REVEAL_RESOLVED',
  'PILE_TRANSFERRED',
  'PILE_DISCARDED',
  'ROUND_STARTED',
  'MATCH_ENDED',
  'SNAPSHOT_RESTORED',
]);
export type PresentationEventType = z.infer<typeof PresentationEventTypeSchema>;

export const PresentationEventSchema = z.object({
  matchId: z.string().min(1),
  eventId: z.string().min(1),
  stateVersion: z.number().int().min(0),
  type: PresentationEventTypeSchema,
  actorId: z.string().optional(),
  recipientId: z.string().optional(),
  count: z.number().int().min(0).optional(),
  claimedRank: RankSchema.optional(),
  revealedCards: z.array(VisibleCardSchema).optional(),
  isTruthful: z.boolean().optional(),
  isBluff: z.boolean().optional(),
  challengeWinnerId: z.string().optional(),
  challengeLoserId: z.string().optional(),
  nextRoundOpenerId: z.string().nullable().optional(),
  summary: z.string().optional(),
});
export type PresentationEvent = z.infer<typeof PresentationEventSchema>;

export type ViewListener = (view: SanitizedMatchView) => void;
export type PresentationEventListener = (event: PresentationEvent) => void;

/**
 * Shared adapter boundary between the React presentation layer and
 * mock (now), local CPU (M6), or online Socket.IO (M7) sessions.
 */
export interface GameSession {
  readonly isMock: boolean;
  getView(): SanitizedMatchView;
  subscribeView(listener: ViewListener): () => void;
  subscribeEvents(listener: PresentationEventListener): () => void;
  submitCommand(command: GameCommand): Promise<CommandAck>;
  dispose(): void;
}
