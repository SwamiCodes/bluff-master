import type {
  ChallengeRevealView,
  CommandAck,
  DeckCount,
  GameCommand,
  MatchPhase,
  MatchResultView,
  PresentationEvent,
  PublicHistoryEntry,
  Rank,
  SeatConnection,
  SessionMode,
  VisibleCard,
} from '@free-arena/contracts';

export interface SeatConfig {
  id: string;
  name: string;
  isLocal: boolean;
  isHost: boolean;
  connection: SeatConnection;
}

export interface MatchConfig {
  matchId: string;
  mode: SessionMode;
  roomCode: string | null;
  deckCount?: DeckCount;
  turnDurationMs?: number;
  seats: readonly SeatConfig[];
}

export interface AuthoritativeSeat {
  readonly id: string;
  readonly name: string;
  readonly seatIndex: number;
  readonly isLocal: boolean;
  readonly isHost: boolean;
  readonly connection: SeatConnection;
  readonly hand: readonly VisibleCard[];
}

export interface LatestClaimRecord {
  readonly claimantId: string;
  readonly claimantName: string;
  readonly rank: Rank;
  readonly count: number;
  /** Physical cards belonging to ONLY the most recent claimed batch (subset of centerPile) */
  readonly batch: readonly VisibleCard[];
  readonly isFinalClaim: boolean;
  readonly isAutomatic: boolean;
}

/**
 * Complete private authoritative engine state.
 * Must NEVER be exposed directly to frontend UI components or CPU policies.
 */
export interface AuthoritativeMatchState {
  readonly matchId: string;
  readonly stateVersion: number;
  readonly mode: SessionMode;
  readonly roomCode: string | null;
  readonly deckCount: DeckCount;
  readonly phase: MatchPhase;
  readonly startedAtMs: number;
  readonly seats: readonly AuthoritativeSeat[];
  readonly activeSeatId: string | null;
  readonly turnId: string;
  readonly turnDeadlineMs: number | null;
  readonly turnDurationMs: number;
  readonly roundId: number;
  readonly lockedRank: Rank | null;
  readonly latestClaim: LatestClaimRecord | null;
  readonly centerPile: readonly VisibleCard[];
  /** Eligible seat IDs who have passed since the latest accepted play */
  readonly passedSinceLastPlay: readonly string[];
  readonly finalClaimPending: boolean;
  readonly discardedCards: readonly VisibleCard[];
  readonly retiredRemovalCards: readonly VisibleCard[];
  readonly challengeReveal: ChallengeRevealView | null;
  readonly winnerId: string | null;
  readonly result: MatchResultView | null;
  readonly statusMessage: string;
  readonly history: readonly PublicHistoryEntry[];
  readonly successfulChallenges: number;
  /** Map of processed command actionId -> CommandAck for idempotent retries */
  readonly processedCommands: Readonly<Record<string, CommandAck>>;
}

export type EngineCommand = GameCommand & {
  actorId: string;
  matchId?: string;
};

export interface TransitionResult {
  readonly ok: boolean;
  readonly state: AuthoritativeMatchState;
  readonly ack: CommandAck;
  readonly events: readonly PresentationEvent[];
}
