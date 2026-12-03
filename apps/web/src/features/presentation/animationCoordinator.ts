import type { PresentationEvent, Rank, VisibleCard } from '@free-arena/contracts';
import { MOTION_BOUNDS, MOTION_DURATIONS, computeDealDurationMs } from './motionTokens';
import type { Point2D, Rect2D } from './useArenaAnchors';

export type TransientEffect =
  | {
      id: string;
      kind: 'countdown';
      step: 3 | 2 | 1;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'shuffle';
      deckCount: 1 | 2;
      center: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'deal';
      deckCount: 1 | 2;
      center: Point2D;
      targets: readonly { seatId: string; isLocal: boolean; point: Point2D }[];
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'card_play';
      actorId: string;
      isLocal: boolean;
      count: number;
      claimedRank?: Rank;
      fromPoints: readonly Point2D[];
      toPoint: Point2D;
      cardWidth: number;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'pass_badge';
      actorId: string;
      actorName: string;
      isLocal?: boolean;
      point: Point2D;
      isAuto?: boolean;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'table_announcement';
      headline: string;
      subtext?: string;
      tone: 'gold' | 'pass' | 'warning' | 'danger' | 'info';
      center: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'pile_collection';
      collectorId: string;
      collectorName: string;
      isLocalCollector: boolean;
      pileCount: number;
      fromPoint: Point2D;
      toPoint: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'pile_discard';
      pileCount: number;
      fromPoint: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'challenge_focus';
      challengerId: string;
      claimantId: string;
      revealedCards: readonly VisibleCard[];
      claimWasTrue: boolean;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'bluff_called';
      challengerName: string;
      claimantName: string;
      center: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'new_round';
      openerName: string;
      isLocalOpener: boolean;
      center: Point2D;
      startedAt: number;
      durationMs: number;
    }
  | {
      id: string;
      kind: 'victory_burst';
      winnerName: string;
      center: Point2D;
      startedAt: number;
      durationMs: number;
    };

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type TransientEffectInput = DistributiveOmit<TransientEffect, 'id' | 'startedAt'>;

export interface EffectMetrics {
  kind: TransientEffect['kind'];
  plannedDurationMs: number;
  actualDurationMs: number;
  cancelled: boolean;
}

export interface CoordinatorContext {
  matchId: string;
  localPlayerId: string;
  deckCount: 1 | 2;
  reducedMotion: boolean;
  centerPile: Point2D;
  localHand: Point2D;
  seats: Record<string, Point2D>;
  seatOrder: readonly { id: string; name: string; isLocal: boolean }[];
  sourceRects?: readonly Rect2D[];
  cardWidth?: number;
}

export type CoordinatorListener = (effects: readonly TransientEffect[]) => void;
export type MetricListener = (metric: EffectMetrics) => void;

/**
 * Centralized Presentation Coordinator (ANIMATIONS.md §12).
 * - Consumes typed PresentationEvents and explicit cinematic triggers.
 * - Deduplicates by `matchId:eventId` to prevent repeated animations or StrictMode double-triggers.
 * - Rejects stale `matchId` or older `stateVersion` events.
 * - Cancels and cleans up active effects on reconnect (`SNAPSHOT_RESTORED`), resize, or unmount.
 * - Never mutates authoritative gameplay state.
 */
export class PresentationCoordinator {
  private activeMatchId: string | null = null;
  private lastStateVersion = -1;
  private readonly seenEventKeys: string[] = [];
  private readonly seenEventSet = new Set<string>();
  private readonly activeEffects = new Map<string, TransientEffect>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly listeners = new Set<CoordinatorListener>();
  private readonly metricListeners = new Set<MetricListener>();
  private effectCounter = 0;
  private disposed = false;

  public getActiveEffects(): readonly TransientEffect[] {
    return Array.from(this.activeEffects.values());
  }

  public subscribe(listener: CoordinatorListener): () => void {
    this.disposed = false;
    this.listeners.add(listener);
    listener(this.getActiveEffects());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeMetrics(listener: MetricListener): () => void {
    this.metricListeners.add(listener);
    return () => {
      this.metricListeners.delete(listener);
    };
  }

  /**
   * Process a typed PresentationEvent from any session adapter (mock, CPU, or online).
   * Returns true if the event was accepted (not duplicate/stale).
   */
  public dispatchEvent(event: PresentationEvent, ctx: CoordinatorContext): boolean {
    if (this.disposed) return false;

    // SNAPSHOT_RESTORED resets active match baseline and cancels stale transient effects
    if (event.type === 'SNAPSHOT_RESTORED') {
      const matchChanged = this.activeMatchId !== event.matchId;
      this.activeMatchId = event.matchId;
      this.lastStateVersion = event.stateVersion;
      if (matchChanged) {
        this.clearSeenEvents();
      }
      this.cancelAll(true);
      return true;
    }

    // Bind match ID on first live event
    if (this.activeMatchId === null) {
      this.activeMatchId = event.matchId;
    } else if (this.activeMatchId !== event.matchId) {
      // Stale event from previous match
      return false;
    }

    // Deduplicate by stable matchId + eventId
    const dedupeKey = `${event.matchId}:${event.eventId}`;
    if (this.seenEventSet.has(dedupeKey)) {
      return false;
    }
    this.recordSeenKey(dedupeKey);

    // Reject out-of-order older stateVersion events
    if (event.stateVersion < this.lastStateVersion) {
      return false;
    }
    this.lastStateVersion = event.stateVersion;

    const rm = ctx.reducedMotion;
    const dur = (ms: number) => (rm ? MOTION_DURATIONS.reducedSnap : ms);

    switch (event.type) {
      case 'DEAL_ACCEPTED': {
        const dealDuration = computeDealDurationMs(
          Math.max(2, ctx.seatOrder.length),
          ctx.deckCount,
          rm,
        );
        this.scheduleEffect({
          id: this.nextId('deal'),
          kind: 'deal',
          deckCount: ctx.deckCount,
          center: ctx.centerPile,
          targets: ctx.seatOrder.map((seat) => ({
            seatId: seat.id,
            isLocal: seat.isLocal,
            point: seat.isLocal ? ctx.localHand : (ctx.seats[seat.id] ?? ctx.centerPile),
          })),
          startedAt: Date.now(),
          durationMs: dealDuration,
        });
        break;
      }

      case 'PLAY_ACCEPTED': {
        const actorId = event.actorId ?? ctx.localPlayerId;
        const isLocal = actorId === ctx.localPlayerId;
        const count = Math.min(MOTION_BOUNDS.maxPlayProxies, Math.max(1, event.count ?? 1));
        const fromPoints: Point2D[] =
          isLocal && ctx.sourceRects && ctx.sourceRects.length > 0
            ? ctx.sourceRects.slice(0, count).map((r) => ({
                x: r.x + r.width / 2,
                y: r.y + r.height / 2,
              }))
            : Array.from({ length: count }, (_, idx) => {
                const base = isLocal ? ctx.localHand : (ctx.seats[actorId] ?? ctx.centerPile);
                return {
                  x: base.x + (idx - (count - 1) / 2) * 10,
                  y: base.y,
                };
              });

        this.scheduleEffect({
          id: this.nextId('play'),
          kind: 'card_play',
          actorId,
          isLocal,
          count,
          claimedRank: event.claimedRank,
          fromPoints,
          toPoint: ctx.centerPile,
          cardWidth: ctx.cardWidth ?? 48,
          startedAt: Date.now(),
          durationMs: dur(MOTION_DURATIONS.cardPlay),
        });
        break;
      }

      case 'PASS_ACCEPTED':
      case 'AUTO_ACTION_ACCEPTED': {
        const actorId = event.actorId ?? ctx.localPlayerId;
        const isLocal = actorId === ctx.localPlayerId;
        const seat = ctx.seatOrder.find((s) => s.id === actorId);
        const actorName = seat?.name ?? 'Player';
        const isAuto = event.type === 'AUTO_ACTION_ACCEPTED';
        const point = isLocal
          ? { x: ctx.localHand.x, y: Math.max(72, ctx.localHand.y - 54) }
          : (ctx.seats[actorId] ?? ctx.centerPile);
        this.scheduleEffect({
          id: this.nextId('pass'),
          kind: 'pass_badge',
          actorId,
          actorName,
          isLocal,
          point,
          isAuto,
          startedAt: Date.now(),
          durationMs: dur(3_000),
        });
        const announcementY =
          ctx.centerPile.y < 180 ? ctx.centerPile.y : Math.max(66, ctx.centerPile.y - 82);
        this.scheduleEffect({
          id: this.nextId('announce'),
          kind: 'table_announcement',
          headline: isAuto
            ? "TIME'S UP!"
            : isLocal
              ? 'YOU PASSED'
              : `${actorName.toUpperCase()} PASSED`,
          subtext: isAuto
            ? (event.summary ?? `${actorName} timed out`)
            : "Next player's turn",
          tone: isAuto ? 'warning' : 'pass',
          center: { x: ctx.centerPile.x, y: announcementY },
          startedAt: Date.now(),
          durationMs: dur(3_000),
        });
        break;
      }

      case 'CHALLENGE_ACCEPTED': {
        const challenger = ctx.seatOrder.find((s) => s.id === event.actorId);
        const claimant = ctx.seatOrder.find((s) => s.id === event.recipientId);
        this.scheduleEffect({
          id: this.nextId('bluff-called'),
          kind: 'bluff_called',
          challengerName: challenger?.name ?? 'Player',
          claimantName: claimant?.name ?? 'Player',
          center: { x: ctx.centerPile.x, y: Math.max(54, ctx.centerPile.y - 78) },
          startedAt: Date.now(),
          durationMs: dur(650),
        });
        break;
      }

      case 'REVEAL_RESOLVED': {
        if (event.revealedCards && event.revealedCards.length > 0) {
          this.scheduleEffect({
            id: this.nextId('reveal'),
            kind: 'challenge_focus',
            challengerId: event.actorId ?? ctx.localPlayerId,
            claimantId: event.recipientId ?? '',
            revealedCards: event.revealedCards,
            claimWasTrue:
              event.isTruthful ?? Boolean(event.summary?.toLowerCase().includes('true')),
            startedAt: Date.now(),
            durationMs: dur(MOTION_DURATIONS.challengeReveal),
          });
        }
        break;
      }

      case 'PILE_TRANSFERRED': {
        const collectorId = event.recipientId ?? ctx.localPlayerId;
        const isLocalCollector = collectorId === ctx.localPlayerId;
        const seat = ctx.seatOrder.find((s) => s.id === collectorId);
        const toPoint = isLocalCollector
          ? ctx.localHand
          : (ctx.seats[collectorId] ?? ctx.centerPile);
        this.scheduleEffect({
          id: this.nextId('collect'),
          kind: 'pile_collection',
          collectorId,
          collectorName: seat?.name ?? 'Player',
          isLocalCollector,
          pileCount: Math.max(1, event.count ?? 1),
          fromPoint: ctx.centerPile,
          toPoint,
          startedAt: Date.now(),
          durationMs: dur(MOTION_DURATIONS.pileCollection),
        });
        break;
      }

      case 'ROUND_STARTED': {
        const openerId = event.nextRoundOpenerId ?? event.actorId ?? ctx.localPlayerId;
        const isLocalOpener = openerId === ctx.localPlayerId;
        const openerSeat = ctx.seatOrder.find((s) => s.id === openerId);
        this.scheduleEffect({
          id: this.nextId('new-round'),
          kind: 'new_round',
          openerName: openerSeat?.name ?? 'Player',
          isLocalOpener,
          center: { x: ctx.centerPile.x, y: Math.max(46, ctx.centerPile.y - 72) },
          startedAt: Date.now(),
          durationMs: dur(680),
        });
        break;
      }

      case 'PILE_DISCARDED': {
        this.scheduleEffect({
          id: this.nextId('discard'),
          kind: 'pile_discard',
          pileCount: Math.max(1, event.count ?? 1),
          fromPoint: ctx.centerPile,
          startedAt: Date.now(),
          durationMs: dur(MOTION_DURATIONS.allPassDiscard),
        });
        this.scheduleEffect({
          id: this.nextId('announce'),
          kind: 'table_announcement',
          headline: 'ALL PASSED!',
          subtext: 'Pile discarded',
          tone: 'gold',
          center: { x: ctx.centerPile.x, y: Math.max(58, ctx.centerPile.y - 82) },
          startedAt: Date.now(),
          durationMs: dur(3_000),
        });
        break;
      }

      case 'MATCH_ENDED': {
        // Only trigger victory celebration when there is a confirmed winner (recipientId set)
        if (event.recipientId && !rm) {
          const seat = ctx.seatOrder.find((s) => s.id === event.recipientId);
          this.scheduleEffect({
            id: this.nextId('victory'),
            kind: 'victory_burst',
            winnerName: seat?.name ?? 'Winner',
            center: ctx.centerPile,
            startedAt: Date.now(),
            durationMs: MOTION_DURATIONS.victoryBurst,
          });
        }
        break;
      }

      case 'MATCH_STARTED':
      case 'TURN_CHANGED':
      default:
        break;
    }

    return true;
  }

  /**
   * Schedule an explicit presentation effect (e.g. Countdown step or Shuffle during match start,
   * or replay in the dev-only AnimationWorkbench).
   */
  public triggerEffect(effect: TransientEffectInput): string {
    if (this.disposed) return '';
    const id = this.nextId(effect.kind);
    const fullEffect: TransientEffect = {
      ...effect,
      id,
      startedAt: Date.now(),
    };
    this.scheduleEffect(fullEffect);
    return id;
  }

  public cancelAll(recordCancelled = true): void {
    if (this.activeEffects.size === 0) return;
    const now = Date.now();
    for (const [id, effect] of this.activeEffects.entries()) {
      const timer = this.timers.get(id);
      if (timer !== undefined) {
        clearTimeout(timer);
        this.timers.delete(id);
      }
      if (recordCancelled) {
        this.emitMetric({
          kind: effect.kind,
          plannedDurationMs: effect.durationMs,
          actualDurationMs: Math.max(0, now - effect.startedAt),
          cancelled: true,
        });
      }
    }
    this.activeEffects.clear();
    this.emit();
  }

  public resetForNewMatch(matchId: string, stateVersion = 0): void {
    this.cancelAll(false);
    this.activeMatchId = matchId;
    this.lastStateVersion = stateVersion;
    this.clearSeenEvents();
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelAll(false);
    this.listeners.clear();
    this.metricListeners.clear();
    this.clearSeenEvents();
  }

  private scheduleEffect(effect: TransientEffect): void {
    // Replace any existing singleton effect of the same kind (e.g. countdown, shuffle, deal, announcement)
    if (
      effect.kind === 'countdown' ||
      effect.kind === 'shuffle' ||
      effect.kind === 'deal' ||
      effect.kind === 'table_announcement'
    ) {
      for (const [existingId, existing] of this.activeEffects.entries()) {
        if (existing.kind === effect.kind) {
          const timer = this.timers.get(existingId);
          if (timer !== undefined) {
            clearTimeout(timer);
            this.timers.delete(existingId);
          }
          this.activeEffects.delete(existingId);
        }
      }
    }

    this.activeEffects.set(effect.id, effect);
    this.emit();

    const timer = setTimeout(() => {
      this.timers.delete(effect.id);
      const current = this.activeEffects.get(effect.id);
      if (!current) return;
      this.activeEffects.delete(effect.id);
      this.emitMetric({
        kind: current.kind,
        plannedDurationMs: current.durationMs,
        actualDurationMs: Math.max(0, Date.now() - current.startedAt),
        cancelled: false,
      });
      this.emit();
    }, effect.durationMs);

    this.timers.set(effect.id, timer);
  }

  private recordSeenKey(key: string): void {
    this.seenEventSet.add(key);
    this.seenEventKeys.push(key);
    while (this.seenEventKeys.length > MOTION_BOUNDS.maxSeenEventIds) {
      const oldest = this.seenEventKeys.shift();
      if (oldest) this.seenEventSet.delete(oldest);
    }
  }

  private clearSeenEvents(): void {
    this.seenEventSet.clear();
    this.seenEventKeys.length = 0;
  }

  private nextId(prefix: string): string {
    this.effectCounter += 1;
    return `${prefix}-${this.effectCounter}`;
  }

  private emit(): void {
    const snapshot = this.getActiveEffects();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private emitMetric(metric: EffectMetrics): void {
    for (const listener of this.metricListeners) {
      listener(metric);
    }
  }
}
