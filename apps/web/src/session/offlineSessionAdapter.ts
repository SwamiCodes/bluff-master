import type {
  CommandAck,
  CpuDifficulty,
  DeckCount,
  GameCommand,
  GameSession,
  PresentationEvent,
  PresentationEventListener,
  SanitizedMatchView,
  ViewListener,
} from '@free-arena/contracts';
import { computeCpuThinkDelayMs, decideCpuCommand } from '@free-arena/cpu';
import {
  applyCommand,
  applyTimeout,
  createMatch,
  createSecureRandom,
  projectSanitizedView,
  type AuthoritativeMatchState,
  type RandomSource,
} from '@free-arena/game-core';

export interface OfflineMatchOptions {
  matchId: string;
  nickname: string;
  totalPlayers: number;
  difficulty: CpuDifficulty;
  deckCount: DeckCount;
  rng?: RandomSource;
  /** Optional fast CPU delay override for automated tests */
  fastCpuDelayMs?: number;
}

const CPU_NAMES = ['Alex', 'Sam', 'Dev', 'Rina', 'Kiran', 'Maya', 'Leo'] as const;

/**
 * Production Offline CPU Session Adapter (M6-D).
 * Connects the shared authoritative `@free-arena/game-core` engine and privacy-isolated
 * `@free-arena/cpu` strategies to the existing `GameSession` UI boundary.
 * - Real 52/104-card Fisher-Yates shuffle & clockwise dealing.
 * - Real strict 30-second turn deadlines (reconciled on tab visibility resume).
 * - Natural bounded CPU thinking delays (cancelled on exit/turn change).
 */
export class OfflineSessionAdapter implements GameSession {
  public readonly isMock = false;

  private readonly localPlayerId = 'p1';
  private readonly difficulty: CpuDifficulty;
  private readonly rng: RandomSource;
  private readonly fastCpuDelayMs?: number;

  private state: AuthoritativeMatchState;
  private active = false;
  private disposed = false;

  private readonly viewListeners = new Set<ViewListener>();
  private readonly eventListeners = new Set<PresentationEventListener>();
  private cpuTimer: ReturnType<typeof setTimeout> | null = null;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private visibilityHandler: (() => void) | null = null;
  private lastEmittedSecond: number | null = null;

  constructor(options: OfflineMatchOptions) {
    this.difficulty = options.difficulty;
    this.rng = options.rng ?? createSecureRandom();
    this.fastCpuDelayMs = options.fastCpuDelayMs;

    const totalPlayers = Math.max(2, Math.min(4, options.totalPlayers));
    const seats = Array.from({ length: totalPlayers }, (_, idx) => ({
      id: `p${idx + 1}`,
      name: idx === 0 ? options.nickname.trim() || 'You' : (CPU_NAMES[idx - 1] ?? `CPU ${idx}`),
      isLocal: idx === 0,
      isHost: idx === 0,
      connection: idx === 0 ? ('connected' as const) : ('cpu' as const),
    }));

    const { state } = createMatch(
      {
        matchId: options.matchId,
        mode: 'cpu',
        roomCode: null,
        deckCount: options.deckCount,
        seats,
      },
      this.rng,
      Date.now(),
    );

    this.state = state;
  }

  /**
   * Begins live turn countdown and CPU scheduling once the match entry intro finishes.
   */
  public startLivePlay(): void {
    this.disposed = false;
    if (this.active) return;
    this.active = true;

    // Anchor first live turn's strict 30s deadline to when live play opens
    const now = Date.now();
    if (this.state.turnDeadlineMs !== null) {
      this.state = {
        ...this.state,
        startedAtMs: now,
        turnDeadlineMs: now + this.state.turnDurationMs,
      };
    }

    this.emitView();
    this.startTimers();
    this.scheduleCpuIfNeeded(false);
  }

  public getView(): SanitizedMatchView {
    return projectSanitizedView(this.state, this.localPlayerId, Date.now());
  }

  public subscribeView(listener: ViewListener): () => void {
    this.disposed = false;
    this.viewListeners.add(listener);
    return () => {
      this.viewListeners.delete(listener);
    };
  }

  public subscribeEvents(listener: PresentationEventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public submitCommand(command: GameCommand): Promise<CommandAck> {
    if (this.disposed || !this.active) {
      return Promise.resolve({
        ok: false,
        actionId: command.actionId,
        code: 'ACTION_UNAVAILABLE',
        message: 'Match is not accepting actions right now.',
      });
    }

    const now = Date.now();
    // Reconcile expired deadline strictly before evaluating late command
    if (this.state.turnDeadlineMs !== null && now >= this.state.turnDeadlineMs) {
      this.resolveTimeout(now);
    }

    const result = applyCommand(
      this.state,
      {
        ...command,
        actorId: this.localPlayerId,
        matchId: this.state.matchId,
        turnId: this.state.turnId,
      },
      now,
    );

    if (!result.ok) {
      return Promise.resolve(result.ack);
    }

    this.clearCpuTimer();
    const hadReveal = result.state.challengeReveal !== null;
    this.state = result.state;
    this.emitEvents(result.events);
    this.emitView();
    this.scheduleCpuIfNeeded(hadReveal);

    return Promise.resolve(result.ack);
  }

  public dispose(): void {
    this.disposed = true;
    this.active = false;
    this.clearCpuTimer();
    if (this.tickInterval !== null) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.viewListeners.clear();
    this.eventListeners.clear();
  }

  private startTimers(): void {
    if (this.tickInterval !== null) return;
    this.tickInterval = setInterval(() => {
      if (this.disposed || !this.active) return;
      const now = Date.now();
      if (this.isTerminal()) {
        this.clearCpuTimer();
        return;
      }
      if (this.state.turnDeadlineMs !== null && now >= this.state.turnDeadlineMs) {
        this.resolveTimeout(now);
      } else if (this.state.turnDeadlineMs !== null) {
        const sec = Math.ceil(Math.max(0, this.state.turnDeadlineMs - now) / 1000);
        if (sec !== this.lastEmittedSecond) {
          this.lastEmittedSecond = sec;
          this.emitView();
        }
      }
    }, 250);

    if (typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (!document.hidden && !this.disposed && this.active) {
          const now = Date.now();
          if (this.state.turnDeadlineMs !== null && now >= this.state.turnDeadlineMs) {
            this.resolveTimeout(now);
          } else {
            this.emitView();
          }
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private resolveTimeout(now: number): void {
    this.clearCpuTimer();
    const res = applyTimeout(this.state, now, this.rng);
    if (!res.ok) return;
    this.state = res.state;
    this.emitEvents(res.events);
    this.emitView();
    this.scheduleCpuIfNeeded(false);
  }

  private scheduleCpuIfNeeded(afterReveal: boolean): void {
    this.clearCpuTimer();
    if (this.disposed || !this.active || this.isTerminal()) return;

    const activeSeat = this.state.seats.find((s) => s.id === this.state.activeSeatId);
    if (!activeSeat || activeSeat.isLocal || activeSeat.connection !== 'cpu') return;

    const remainingMs =
      this.state.turnDeadlineMs !== null
        ? Math.max(0, this.state.turnDeadlineMs - Date.now())
        : 30_000;

    const baseDelay =
      this.fastCpuDelayMs ?? computeCpuThinkDelayMs(this.difficulty, remainingMs, this.rng);
    const delayMs =
      afterReveal && this.fastCpuDelayMs === undefined
        ? Math.min(remainingMs - 1000, Math.max(10_000, baseDelay + 900))
        : afterReveal
          ? Math.min(remainingMs - 1000, baseDelay + 900)
          : baseDelay;
    const expectedTurnId = this.state.turnId;

    this.cpuTimer = setTimeout(() => {
      this.cpuTimer = null;
      if (this.disposed || !this.active || this.state.turnId !== expectedTurnId) return;

      const now = Date.now();
      if (this.state.turnDeadlineMs !== null && now >= this.state.turnDeadlineMs) {
        this.resolveTimeout(now);
        return;
      }

      // Privacy boundary: CPU receives ONLY its own SanitizedMatchView
      const cpuView = projectSanitizedView(this.state, activeSeat.id, now);
      const command = decideCpuCommand(
        {
          view: cpuView,
          difficulty: this.difficulty,
          turnId: this.state.turnId,
        },
        this.rng,
      );

      const result = applyCommand(
        this.state,
        {
          ...command,
          actorId: activeSeat.id,
          matchId: this.state.matchId,
          turnId: this.state.turnId,
        },
        now,
      );

      if (!result.ok) return;
      const revealShown = result.state.challengeReveal !== null;
      this.state = result.state;
      this.emitEvents(result.events);
      this.emitView();
      this.scheduleCpuIfNeeded(revealShown);
    }, Math.max(120, delayMs));
  }

  private clearCpuTimer(): void {
    if (this.cpuTimer !== null) {
      clearTimeout(this.cpuTimer);
      this.cpuTimer = null;
    }
  }

  private isTerminal(): boolean {
    return (
      this.state.phase === 'MATCH_FINISHED' ||
      this.state.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS'
    );
  }

  private emitView(): void {
    const view = this.getView();
    this.lastEmittedSecond = view.turnDeadline
      ? Math.ceil(Math.max(0, view.turnDeadline.remainingMs) / 1000)
      : null;
    for (const listener of this.viewListeners) {
      listener(view);
    }
  }

  private emitEvents(events: readonly PresentationEvent[]): void {
    for (const event of events) {
      for (const listener of this.eventListeners) {
        listener(event);
      }
    }
  }
}
