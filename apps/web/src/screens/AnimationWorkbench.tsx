import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX, Sparkles, ArrowLeft } from 'lucide-react';
import {
  SanitizedMatchViewSchema,
  formatRankQuantity,
  getMaxPlayCount,
  type DeckCount,
  type GameCommand,
  type SanitizedMatchView,
} from '@free-arena/contracts';
import { GameArena } from '../features/arena';
import { MatchResultOverlay } from '../features/arena/MatchResultOverlay';
import { createDeckInstances } from '../features/cards';
import {
  MOTION_DURATIONS,
  PresentationCoordinator,
  audioService,
  computeDealDurationMs,
  useArenaAnchors,
  type CoordinatorContext,
  type EffectMetrics,
  type TransientEffect,
} from '../features/presentation';
import { useReducedMotionPreference } from '../platform/useReducedMotion';
import { useSettingsStore } from '../stores/settingsStore';

function buildReviewView(
  playerCount: number,
  deckCount: DeckCount,
  stressHand: boolean,
  nonce: number,
): SanitizedMatchView {
  const deck = createDeckInstances(deckCount, `anim-${nonce}`);
  const perSeat = Math.floor(deck.length / playerCount);
  const localHand = stressHand ? createDeckInstances(2, `stress-${nonce}`) : deck.slice(0, perSeat);
  const names = ['You', 'Alex', 'Sam', 'Dev', 'Rina', 'Kiran', 'Maya', 'Leo'];

  return SanitizedMatchViewSchema.parse({
    matchId: `anim-review-${nonce}`,
    stateVersion: 1,
    mode: 'cpu',
    isMock: true,
    mockScenarioLabel: 'DEV · Animation Workbench',
    roomCode: 'ANIM04',
    deckCount,
    phase: 'TURN_ACTIVE',
    connectionStatus: 'connected',
    reconnectRemainingMs: null,
    localPlayerId: 'p1',
    activeSeatId: 'p1',
    seats: Array.from({ length: playerCount }, (_, idx) => ({
      id: `p${idx + 1}`,
      name: names[idx] ?? `Player ${idx + 1}`,
      seatIndex: idx,
      cardCount: idx === 0 ? localHand.length : perSeat,
      isLocal: idx === 0,
      isHost: idx === 0,
      isActiveTurn: idx === 0,
      isProvisionalWinner: false,
      connection: idx === 0 ? 'connected' : 'cpu',
    })),
    localHand,
    pileCount: 6,
    retiredCount: 0,
    activeRank: 'K',
    latestClaim: {
      claimantId: 'p2',
      claimantName: 'Alex',
      rank: 'K',
      count: 2,
      isFinalClaim: false,
    },
    challengeReveal: null,
    legalActions: {
      canPlay: true,
      canChooseOpeningRank: false,
      lockedRank: 'K',
      maxPlayCount: getMaxPlayCount(deckCount),
      canCallBluff: true,
      canPass: true,
      isFinalResponse: false,
    },
    turnDeadline: {
      actorId: 'p1',
      durationMs: 30_000,
      remainingMs: 24_000,
      deadlineEpochMs: null,
      isPaused: false,
    },
    statusMessage: 'Animation Workbench · Tap any replay trigger above',
    history: [],
    result: null,
  });
}

/**
 * Development-only M4 Animation & Sound Review Workbench (`/dev/animations`).
 * Strictly excluded from production builds via `import.meta.env.DEV`.
 * Keeps review controls in a compact strip above the untouched M2 GameArena surface.
 */
export function AnimationWorkbench() {
  const [playerCount, setPlayerCount] = useState(4);
  const [deckCount, setDeckCount] = useState<DeckCount>(1);
  const [stressHand, setStressHand] = useState(false);
  const [nonce, setNonce] = useState(1);

  const soundEffects = useSettingsStore((s) => s.soundEffects);
  const setSoundEffects = useSettingsStore((s) => s.setSoundEffects);
  const reducedMotionPref = useSettingsStore((s) => s.reducedMotion);
  const setReducedMotion = useSettingsStore((s) => s.setReducedMotion);
  const effectiveReducedMotion = useReducedMotionPreference();

  const [view, setView] = useState<SanitizedMatchView>(() =>
    buildReviewView(4, 1, false, 1),
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [transientEffects, setTransientEffects] = useState<readonly TransientEffect[]>([]);
  const [lastMetric, setLastMetric] = useState<EffectMetrics | null>(null);
  const [sequenceRunning, setSequenceRunning] = useState(false);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const coordinator = useMemo(() => new PresentationCoordinator(), []);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearScheduled = useCallback(() => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current = [];
    setSequenceRunning(false);
  }, []);

  const { measureAnchors, measureCardRects } = useArenaAnchors(arenaRef, () => {
    coordinator.cancelAll(true);
  });

  useEffect(() => {
    const unsubEffects = coordinator.subscribe(setTransientEffects);
    const unsubMetrics = coordinator.subscribeMetrics(setLastMetric);
    return () => {
      clearScheduled();
      unsubEffects();
      unsubMetrics();
      coordinator.dispose();
    };
  }, [coordinator, clearScheduled]);

  const rebuildScene = useCallback(
    (nextPlayers: number, nextDecks: DeckCount, nextStress: boolean) => {
      clearScheduled();
      coordinator.cancelAll(false);
      const nextNonce = nonce + 1;
      setNonce(nextNonce);
      const nextView = buildReviewView(nextPlayers, nextDecks, nextStress, nextNonce);
      coordinator.resetForNewMatch(nextView.matchId, nextView.stateVersion);
      setView(nextView);
      setSelectedIds([]);
    },
    [clearScheduled, coordinator, nonce],
  );

  const buildCtx = useCallback(
    (sourceIds?: readonly string[]): CoordinatorContext => {
      const anchors = measureAnchors();
      return {
        matchId: view.matchId,
        localPlayerId: view.localPlayerId,
        deckCount: view.deckCount,
        reducedMotion: effectiveReducedMotion,
        centerPile: anchors.centerPile,
        localHand: anchors.localHand,
        seats: anchors.seats,
        seatOrder: view.seats.map((s) => ({ id: s.id, name: s.name, isLocal: s.isLocal })),
        sourceRects: sourceIds ? measureCardRects(sourceIds) : undefined,
        cardWidth: 52,
      };
    },
    [effectiveReducedMotion, measureAnchors, measureCardRects, view],
  );

  const replayCountdown = () => {
    clearScheduled();
    coordinator.cancelAll(false);
    setView((v) => ({ ...v, challengeReveal: null, result: null }));
    setSequenceRunning(true);
    const stepMs = effectiveReducedMotion ? 220 : 650;
    const steps: (3 | 2 | 1)[] = [3, 2, 1];
    steps.forEach((step, idx) => {
      timersRef.current.push(
        setTimeout(() => {
          coordinator.triggerEffect({
            kind: 'countdown',
            step,
            durationMs: stepMs,
          });
          if (idx === steps.length - 1) {
            timersRef.current.push(
              setTimeout(() => {
                setSequenceRunning(false);
              }, stepMs),
            );
          }
        }, idx * stepMs),
      );
    });
  };

  const replayShuffle = () => {
    clearScheduled();
    const anchors = measureAnchors();
    setView((v) => ({ ...v, challengeReveal: null, result: null }));
    coordinator.triggerEffect({
      kind: 'shuffle',
      deckCount: view.deckCount,
      center: anchors.centerPile,
      durationMs: effectiveReducedMotion
        ? MOTION_DURATIONS.reducedSnap
        : MOTION_DURATIONS.shuffle,
    });
  };

  const replayDeal = () => {
    clearScheduled();
    const ctx = buildCtx();
    setView((v) => ({ ...v, challengeReveal: null, result: null }));
    coordinator.dispatchEvent(
      {
        matchId: view.matchId,
        eventId: `wb-deal-${Date.now()}`,
        stateVersion: view.stateVersion + 1,
        type: 'DEAL_ACCEPTED',
      },
      ctx,
    );
    setView((v) => ({ ...v, stateVersion: v.stateVersion + 1 }));
  };

  const replaySelection = () => {
    const firstTwo = view.localHand.slice(0, 2).map((c) => c.id);
    if (selectedIds.length > 0) {
      audioService.play('deselect');
      setSelectedIds([]);
    } else {
      audioService.play('select');
      setSelectedIds(firstTwo);
    }
  };

  const replayLocalPlay = () => {
    const ids =
      selectedIds.length > 0 ? selectedIds : view.localHand.slice(0, 2).map((c) => c.id);
    if (ids.length === 0) return;
    const ctx = buildCtx(ids);
    const nextVer = view.stateVersion + 1;
    coordinator.dispatchEvent(
      {
        matchId: view.matchId,
        eventId: `wb-lplay-${Date.now()}`,
        stateVersion: nextVer,
        type: 'PLAY_ACCEPTED',
        actorId: 'p1',
        count: ids.length,
        claimedRank: 'K',
      },
      ctx,
    );
    setView((v) => ({
      ...v,
      stateVersion: nextVer,
      challengeReveal: null,
      result: null,
      pileCount: v.pileCount + ids.length,
      latestClaim: {
        claimantId: 'p1',
        claimantName: 'You',
        rank: 'K',
        count: ids.length,
        isFinalClaim: false,
      },
      statusMessage: `You claimed ${formatRankQuantity(ids.length, 'K')}`,
    }));
    setSelectedIds([]);
  };

  const replayOpponentPlay = () => {
    const opp = view.seats[1];
    if (!opp) return;
    const ctx = buildCtx();
    const nextVer = view.stateVersion + 1;
    coordinator.dispatchEvent(
      {
        matchId: view.matchId,
        eventId: `wb-oplay-${Date.now()}`,
        stateVersion: nextVer,
        type: 'PLAY_ACCEPTED',
        actorId: opp.id,
        count: 2,
        claimedRank: 'K',
      },
      ctx,
    );
    setView((v) => ({
      ...v,
      stateVersion: nextVer,
      challengeReveal: null,
      result: null,
      pileCount: v.pileCount + 2,
      latestClaim: {
        claimantId: opp.id,
        claimantName: opp.name,
        rank: 'K',
        count: 2,
        isFinalClaim: false,
      },
      statusMessage: `${opp.name} claimed 2 Kings`,
    }));
  };

  const replayChallenge = (claimWasTrue: boolean) => {
    clearScheduled();
    const opp = view.seats[1];
    const oppId = opp?.id ?? 'p2';
    const oppName = opp?.name ?? 'Alex';
    const batchCount = deckCount === 2 ? 6 : 3;
    const revealedCards = Array.from({ length: batchCount }, (_, i) => ({
      id: `rev-${Date.now()}-${i}`,
      rank: claimWasTrue || i > 0 ? ('K' as const) : ('Q' as const),
      suit: (['spades', 'hearts', 'diamonds', 'clubs'] as const)[i % 4] ?? 'spades',
    }));

    setView((v) => ({
      ...v,
      stateVersion: v.stateVersion + 1,
      phase: 'CHALLENGE_REVEAL',
      result: null,
      challengeReveal: {
        challengerId: 'p1',
        challengerName: 'You',
        claimantId: oppId,
        claimantName: oppName,
        claimedRank: 'K',
        claimedCount: batchCount,
        revealedCards,
        claimWasTrue,
        isTruthful: claimWasTrue,
        isBluff: !claimWasTrue,
        challengeWinnerId: claimWasTrue ? oppId : 'p1',
        challengeWinnerName: claimWasTrue ? oppName : 'You',
        challengeLoserId: claimWasTrue ? 'p1' : oppId,
        challengeLoserName: claimWasTrue ? 'You' : oppName,
        pileCollectorId: claimWasTrue ? 'p1' : oppId,
        collectorId: claimWasTrue ? 'p1' : oppId,
        collectorName: claimWasTrue ? 'You' : oppName,
        pileCountCollected: Math.max(batchCount, v.pileCount),
        nextRoundOpenerId: claimWasTrue ? oppId : 'p1',
        nextRoundOpenerName: claimWasTrue ? oppName : 'You',
      },
      statusMessage: claimWasTrue
        ? `TRUE CLAIM! · You take ${Math.max(batchCount, v.pileCount)} cards · ${oppName}'s TURN`
        : `BLUFF CAUGHT! · ${oppName} takes ${Math.max(batchCount, v.pileCount)} cards · YOUR TURN`,
    }));
  };

  const replayCollection = (toLocal: boolean) => {
    const opp = view.seats[1];
    const collectorId = toLocal ? 'p1' : (opp?.id ?? 'p2');
    const ctx = buildCtx();
    const nextVer = view.stateVersion + 1;
    const collected = Math.max(4, view.pileCount);
    coordinator.dispatchEvent(
      {
        matchId: view.matchId,
        eventId: `wb-collect-${Date.now()}`,
        stateVersion: nextVer,
        type: 'PILE_TRANSFERRED',
        recipientId: collectorId,
        count: collected,
      },
      ctx,
    );
    setView((v) => ({
      ...v,
      stateVersion: nextVer,
      phase: 'ROUND_OPEN',
      challengeReveal: null,
      result: null,
      pileCount: 0,
      statusMessage: `${toLocal ? 'You' : (opp?.name ?? 'Alex')} collected ${collected} cards`,
    }));
  };

  const replayDiscard = () => {
    const ctx = buildCtx();
    const nextVer = view.stateVersion + 1;
    coordinator.dispatchEvent(
      {
        matchId: view.matchId,
        eventId: `wb-discard-${Date.now()}`,
        stateVersion: nextVer,
        type: 'PILE_DISCARDED',
        count: Math.max(4, view.pileCount),
      },
      ctx,
    );
    setView((v) => ({
      ...v,
      stateVersion: nextVer,
      phase: 'ROUND_OPEN',
      challengeReveal: null,
      result: null,
      pileCount: 0,
      activeRank: null,
      latestClaim: null,
      statusMessage: 'All passed · Pile retired face-down',
    }));
  };

  const replayVictory = (neutral: boolean) => {
    clearScheduled();
    const ctx = buildCtx();
    const nextVer = view.stateVersion + 1;
    if (!neutral) {
      coordinator.dispatchEvent(
        {
          matchId: view.matchId,
          eventId: `wb-win-${Date.now()}`,
          stateVersion: nextVer,
          type: 'MATCH_ENDED',
          recipientId: 'p1',
        },
        ctx,
      );
    }
    timersRef.current.push(
      setTimeout(
        () => {
          setView((v) => ({
            ...v,
            stateVersion: nextVer,
            phase: neutral ? 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS' : 'MATCH_FINISHED',
            challengeReveal: null,
            result: neutral
              ? {
                  outcome: 'insufficient_players',
                  winnerId: null,
                  winnerName: null,
                  durationSeconds: 68,
                  successfulChallenges: 0,
                }
              : {
                  outcome: 'winner',
                  winnerId: 'p1',
                  winnerName: 'You',
                  durationSeconds: 112,
                  successfulChallenges: 2,
                },
          }));
        },
        neutral || effectiveReducedMotion ? 60 : 520,
      ),
    );
  };

  const handleToggleCard = (cardId: string) => {
    setSelectedIds((prev) =>
      prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : prev.length < view.legalActions.maxPlayCount
          ? [...prev, cardId]
          : prev,
    );
  };

  const handleArenaCommand = (cmd: GameCommand) => {
    if (cmd.type === 'PLAY_CARDS') replayLocalPlay();
    else if (cmd.type === 'CALL_BLUFF') replayChallenge(false);
    else replayDiscard();
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-arena-bg text-text-primary">
      {/* External Review Control Strip — strictly separated from the GameArena surface */}
      <header
        data-testid="animation-workbench-bar"
        className="z-50 flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border-subtle bg-surface px-2.5 py-1.5 text-[11px]"
      >
        <Link
          to="/home"
          className="inline-flex items-center gap-1 rounded border border-border-subtle bg-surface-raised px-2 py-1 font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3 w-3" />
          App
        </Link>
        <span className="font-semibold text-gold">M4 Animations</span>

        {/* Seat / Deck / Stress controls */}
        <label className="inline-flex items-center gap-1 text-text-secondary">
          Seats
          <select
            aria-label="Player count"
            value={playerCount}
            onChange={(e) => {
              const next = Number(e.target.value);
              setPlayerCount(next);
              rebuildScene(next, deckCount, stressHand);
            }}
            className="rounded border border-border-control bg-arena-bg px-1 py-0.5 text-text-primary"
          >
            {[2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n}P
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => {
            const next: DeckCount = deckCount === 1 ? 2 : 1;
            setDeckCount(next);
            rebuildScene(playerCount, next, stressHand);
          }}
          className="rounded border border-border-control bg-surface-raised px-2 py-0.5 font-medium"
        >
          {deckCount === 1 ? '1 Deck' : '2 Decks'}
        </button>

        <button
          type="button"
          onClick={() => {
            const next = !stressHand;
            setStressHand(next);
            rebuildScene(playerCount, deckCount, next);
          }}
          className={`rounded border px-2 py-0.5 font-medium ${
            stressHand
              ? 'border-gold bg-gold text-on-gold'
              : 'border-border-control bg-surface-raised'
          }`}
        >
          104-Card
        </button>

        <button
          type="button"
          onClick={() => {
            setReducedMotion(!reducedMotionPref);
          }}
          aria-pressed={reducedMotionPref}
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium ${
            reducedMotionPref
              ? 'border-gold bg-gold text-on-gold'
              : 'border-border-control bg-surface-raised'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          Reduced Motion
        </button>

        <button
          type="button"
          onClick={() => {
            setSoundEffects(!soundEffects);
          }}
          aria-pressed={soundEffects}
          className="inline-flex items-center gap-1 rounded border border-border-control bg-surface-raised px-2 py-0.5 font-medium"
        >
          {soundEffects ? <Volume2 className="h-3 w-3 text-gold" /> : <VolumeX className="h-3 w-3" />}
          {soundEffects ? 'SFX ON' : 'SFX OFF'}
        </button>

        <span className="mx-1 h-4 w-px bg-border-subtle" aria-hidden="true" />

        {/* Replay buttons */}
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'countdown', label: 'Countdown', fn: replayCountdown },
            { id: 'shuffle', label: 'Shuffle', fn: replayShuffle },
            { id: 'deal', label: 'Deal', fn: replayDeal },
            { id: 'select', label: 'Select', fn: replaySelection },
            { id: 'local-play', label: 'Local Play', fn: replayLocalPlay },
            { id: 'opp-play', label: 'Opp Play', fn: replayOpponentPlay },
            {
              id: 'chal-true',
              label: 'True Chal',
              fn: () => {
                replayChallenge(true);
              },
            },
            {
              id: 'chal-false',
              label: 'False Chal',
              fn: () => {
                replayChallenge(false);
              },
            },
            {
              id: 'col-local',
              label: 'Local Collect',
              fn: () => {
                replayCollection(true);
              },
            },
            {
              id: 'col-opp',
              label: 'Opp Collect',
              fn: () => {
                replayCollection(false);
              },
            },
            { id: 'discard', label: 'Discard', fn: replayDiscard },
            {
              id: 'victory',
              label: 'Victory',
              fn: () => {
                replayVictory(false);
              },
            },
            {
              id: 'neutral',
              label: 'Neutral End',
              fn: () => {
                replayVictory(true);
              },
            },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              data-testid={`replay-${btn.id}`}
              onClick={btn.fn}
              className="rounded border border-border-subtle bg-arena-bg/80 px-2 py-0.5 font-medium text-text-primary hover:border-gold hover:text-gold"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {lastMetric ? (
          <span
            data-testid="last-animation-metric"
            className="ml-auto rounded bg-arena-bg px-2 py-0.5 font-mono text-[10px] text-gold"
          >
            {lastMetric.kind}: {lastMetric.actualDurationMs}ms (target {lastMetric.plannedDurationMs}ms)
            {lastMetric.cancelled ? ' [cancelled]' : ''}
          </span>
        ) : (
          <span className="ml-auto font-mono text-[10px] text-text-muted">
            Deal target: {computeDealDurationMs(playerCount, deckCount, effectiveReducedMotion)}ms
          </span>
        )}
      </header>

      {/* Untouched M2 GameArena Surface */}
      <div className="relative min-h-0 flex-1">
        <GameArena
          arenaRef={arenaRef}
          view={view}
          selectedCardIds={selectedIds}
          pending={false}
          interactionDisabled={sequenceRunning}
          transientEffects={transientEffects}
          suppressRotatePrompt
          onToggleCard={handleToggleCard}
          onClearSelection={() => {
            setSelectedIds([]);
          }}
          onSubmitCommand={handleArenaCommand}
        />

        {view.result ? (
          <MatchResultOverlay
            result={view.result}
            localPlayerId={view.localPlayerId}
            mode="cpu"
            onPlayAgain={() => {
              rebuildScene(playerCount, deckCount, stressHand);
            }}
            onReturnHome={() => {
              setView((v) => ({ ...v, result: null, phase: 'TURN_ACTIVE' }));
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
