import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type {
  GameCommand,
  PresentationEvent,
  SanitizedMatchView,
} from '@free-arena/contracts';
import { GameArena } from '../features/arena';
import { ExitConfirmDialog } from '../features/arena/ExitConfirmDialog';
import { MatchResultOverlay } from '../features/arena/MatchResultOverlay';
import { ReconnectOverlay } from '../features/arena/ReconnectOverlay';
import { HistoryDrawer } from '../features/history/HistoryDrawer';
import {
  MOTION_DURATIONS,
  PresentationCoordinator,
  computeDealDurationMs,
  useArenaAnchors,
  type CoordinatorContext,
  type TransientEffect,
} from '../features/presentation';
import { SettingsDialog } from '../features/settings/SettingsDialog';
import { useReducedMotionPreference } from '../platform/useReducedMotion';
import { OfflineSessionAdapter } from '../session/offlineSessionAdapter';
import { onlineSession } from '../session/onlineSessionAdapter';
import { useAppFlowStore } from '../stores/appFlowStore';

type EntryIntroStage = 'countdown_3' | 'countdown_2' | 'countdown_1' | 'shuffle' | 'deal' | 'live';

/**
 * Screens 08–15, 16, 18, 19 — Complete Production Match Flow (`/play`).
 * - `mode === 'cpu'`: Real offline `@free-arena/game-core` + `@free-arena/cpu` via `OfflineSessionAdapter`.
 * - `mode === 'online'`: Real authoritative Socket.IO server via `onlineSession`.
 */
export function MatchScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const modeParam = params.get('mode');
  const skipIntro = params.get('skipIntro') === '1';

  const activeMode = useAppFlowStore((s) => s.activeMode);
  const cpuConfig = useAppFlowStore((s) => s.cpuConfig);
  const reducedMotion = useReducedMotionPreference();

  const mode: 'cpu' | 'online' =
    modeParam === 'online' ? 'online' : modeParam === 'cpu' ? 'cpu' : activeMode;

  const [matchNonce, setMatchNonce] = useState(0);
  const [introStage, setIntroStage] = useState<EntryIntroStage>(skipIntro ? 'live' : 'countdown_3');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [transientEffects, setTransientEffects] = useState<readonly TransientEffect[]>([]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const coordinator = useMemo(() => new PresentationCoordinator(), []);
  const pendingSourceIdsRef = useRef<readonly string[] | undefined>(undefined);

  const { measureAnchors, measureCardRects } = useArenaAnchors(arenaRef, () => {
    coordinator.cancelAll(true);
  });

  // Real OfflineSessionAdapter for Play vs CPU
  const offlineAdapter = useMemo(() => {
    if (mode !== 'cpu') return null;
    return new OfflineSessionAdapter({
      matchId: `cpu-${matchNonce}-${Date.now()}`,
      nickname: cpuConfig.nickname || 'You',
      totalPlayers: cpuConfig.totalPlayers,
      difficulty: cpuConfig.difficulty,
      deckCount: cpuConfig.deckCount,
    });
  }, [mode, cpuConfig, matchNonce]);

  const [view, setView] = useState<SanitizedMatchView | null>(() => {
    if (offlineAdapter) return offlineAdapter.getView();
    if (mode === 'online' && onlineSession.hasMatchView()) {
      return onlineSession.getView();
    }
    return null;
  });

  const viewRef = useRef(view);
  viewRef.current = view;

  const buildCtx = useCallback(
    (snap: SanitizedMatchView, sourceIds?: readonly string[]): CoordinatorContext => {
      const anchors = measureAnchors();
      return {
        matchId: snap.matchId,
        localPlayerId: snap.localPlayerId,
        deckCount: snap.deckCount,
        reducedMotion,
        centerPile: anchors.centerPile,
        localHand: anchors.localHand,
        seats: anchors.seats,
        seatOrder: snap.seats.map((s) => ({ id: s.id, name: s.name, isLocal: s.isLocal })),
        sourceRects: sourceIds ? measureCardRects(sourceIds) : undefined,
        cardWidth: 52,
      };
    },
    [measureAnchors, measureCardRects, reducedMotion],
  );

  // Subscribe to transient motion effects & dispose on unmount
  useEffect(() => {
    const unsubEffects = coordinator.subscribe(setTransientEffects);
    return () => {
      unsubEffects();
      coordinator.dispose();
    };
  }, [coordinator]);

  // Wire OfflineSessionAdapter OR real Socket.IO onlineSession
  useEffect(() => {
    setSelectedIds([]);
    setFeedback(null);

    const pruneSelection = (next: SanitizedMatchView) => {
      setSelectedIds((prev) => {
        if (prev.length === 0) return prev;
        const handSet = new Set(next.localHand.map((c) => c.id));
        const filtered = prev.filter((id) => handSet.has(id));
        return filtered.length === prev.length ? prev : filtered;
      });
    };

    if (offlineAdapter) {
      const firstView = offlineAdapter.getView();
      coordinator.resetForNewMatch(firstView.matchId, firstView.stateVersion);
      setView(firstView);

      const unsubView = offlineAdapter.subscribeView((next) => {
        setView(next);
        pruneSelection(next);
      });

      const unsubEvents = offlineAdapter.subscribeEvents((event: PresentationEvent) => {
        const snap = viewRef.current;
        if (!snap) return;
        const sourceIds =
          event.type === 'PLAY_ACCEPTED' && event.actorId === snap.localPlayerId
            ? pendingSourceIdsRef.current
            : undefined;
        pendingSourceIdsRef.current = undefined;
        coordinator.dispatchEvent(event, buildCtx(snap, sourceIds));
      });

      return () => {
        unsubView();
        unsubEvents();
        offlineAdapter.dispose();
      };
    }

    // Online authoritative Socket.IO path
    if (!onlineSession.hasMatchView()) {
      void onlineSession.tryReconnect().then((ack) => {
        if (!ack || !ack.ok) {
          void navigate('/multiplayer');
        } else if (!ack.matchView) {
          void navigate('/lobby');
        }
      });
    } else {
      const firstView = onlineSession.getView();
      coordinator.resetForNewMatch(firstView.matchId, firstView.stateVersion);
      setView(firstView);
    }

    const unsubRoom = onlineSession.subscribeRoom((roomState) => {
      if (roomState.room?.status === 'lobby') {
        void navigate('/lobby');
      }
    });

    const unsubView = onlineSession.subscribeView((next) => {
      const prevVersion = viewRef.current?.stateVersion;
      setView(next);
      pruneSelection(next);
      // Never let a delayed/lost mobile socket ACK freeze buttons once the server state has advanced
      if (prevVersion !== undefined && next.stateVersion > prevVersion) {
        setPending(false);
      }
    });

    const unsubEvents = onlineSession.subscribeEvents((event: PresentationEvent) => {
      const snap = viewRef.current;
      if (!snap) return;
      const sourceIds =
        event.type === 'PLAY_ACCEPTED' && event.actorId === snap.localPlayerId
          ? pendingSourceIdsRef.current
          : undefined;
      pendingSourceIdsRef.current = undefined;
      coordinator.dispatchEvent(event, buildCtx(snap, sourceIds));
    });

    return () => {
      unsubRoom();
      unsubView();
      unsubEvents();
    };
  }, [offlineAdapter, coordinator, buildCtx, navigate]);

  // Start live clock & CPU turns as soon as intro transitions to 'live'
  useEffect(() => {
    if (introStage === 'live' && offlineAdapter) {
      offlineAdapter.startLivePlay();
    }
  }, [introStage, offlineAdapter]);

  const hasView = view !== null;

  // Continuous Game Start Cinematic Sequence: Countdown (3s per ANIMATIONS.md §3) -> Shuffle -> Deal -> Live
  useEffect(() => {
    if (introStage === 'live' || !viewRef.current) return;

    const snap = viewRef.current;
    // In online mode, keep intro crisp (or skip on reconnect snapshot) so player never loses turn time
    const isOnlineFast = mode === 'online';
    const countdownMs = reducedMotion ? 160 : isOnlineFast ? 450 : MOTION_DURATIONS.countdownStep;
    const shuffleMs = reducedMotion ? MOTION_DURATIONS.reducedSnap : MOTION_DURATIONS.shuffle;
    const dealMs = computeDealDurationMs(snap.seats.length, snap.deckCount, reducedMotion);

    const anchors = measureAnchors();

    if (introStage === 'countdown_3') {
      coordinator.triggerEffect({ kind: 'countdown', step: 3, durationMs: countdownMs });
    } else if (introStage === 'countdown_2') {
      coordinator.triggerEffect({ kind: 'countdown', step: 2, durationMs: countdownMs });
    } else if (introStage === 'countdown_1') {
      coordinator.triggerEffect({ kind: 'countdown', step: 1, durationMs: countdownMs });
    } else if (introStage === 'shuffle') {
      coordinator.triggerEffect({
        kind: 'shuffle',
        deckCount: snap.deckCount,
        center: anchors.centerPile,
        durationMs: shuffleMs,
      });
    } else {
      coordinator.triggerEffect({
        kind: 'deal',
        deckCount: snap.deckCount,
        center: anchors.centerPile,
        targets: snap.seats.map((s) => ({
          seatId: s.id,
          isLocal: s.isLocal,
          point: s.isLocal ? anchors.localHand : (anchors.seats[s.id] ?? anchors.centerPile),
        })),
        durationMs: dealMs,
      });
    }

    const nextMap: Record<Exclude<EntryIntroStage, 'live'>, { next: EntryIntroStage; ms: number }> = {
      countdown_3: { next: 'countdown_2', ms: countdownMs },
      countdown_2: { next: 'countdown_1', ms: countdownMs },
      countdown_1: { next: 'shuffle', ms: countdownMs },
      shuffle: { next: 'deal', ms: shuffleMs },
      deal: { next: 'live', ms: dealMs },
    };

    const step = nextMap[introStage];
    const timer = window.setTimeout(() => {
      setIntroStage(step.next);
    }, step.ms);

    return () => {
      window.clearTimeout(timer);
    };
  }, [introStage, reducedMotion, coordinator, measureAnchors, mode, hasView]);

  const handleToggleCard = (cardId: string) => {
    if (introStage !== 'live' || !view) return;
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        setFeedback(null);
        return prev.filter((id) => id !== cardId);
      }
      const cap = Math.min(view.legalActions.maxPlayCount, view.localHand.length);
      if (prev.length >= cap) {
        setFeedback(`Maximum ${cap} cards`);
        return prev;
      }
      setFeedback(null);
      return [...prev, cardId];
    });
  };

  const handleSubmitCommand = (command: GameCommand) => {
    if (pending || introStage !== 'live') return;
    setPending(true);
    setFeedback(null);

    const prePlaySourceIds = command.type === 'PLAY_CARDS' ? [...command.cardIds] : undefined;
    pendingSourceIdsRef.current = prePlaySourceIds;

    const session = offlineAdapter ?? onlineSession;
    void session
      .submitCommand(command)
      .then((ack) => {
        setPending(false);
        if (!ack.ok) {
          pendingSourceIdsRef.current = undefined;
          setFeedback(ack.message);
          return;
        }
        setSelectedIds([]);
      })
      .catch(() => {
        setPending(false);
        pendingSourceIdsRef.current = undefined;
        setFeedback('Action could not reach server. Please try again.');
      });
  };

  const handleConfirmExit = () => {
    coordinator.cancelAll(false);
    setExitOpen(false);
    if (offlineAdapter) {
      offlineAdapter.dispose();
      void navigate('/home');
    } else {
      void onlineSession.leaveRoom().then(() => {
        void navigate('/home');
      });
    }
  };

  const handlePlayAgain = () => {
    coordinator.cancelAll(false);
    if (offlineAdapter) {
      setMatchNonce((n) => n + 1);
      setIntroStage(skipIntro ? 'live' : 'countdown_3');
    } else {
      // Approved M7 policy: Rematch returns remaining connected players to the lobby
      void onlineSession.requestRematch().then((ack) => {
        if (ack.ok) {
          void navigate('/lobby');
        }
      });
    }
  };

  if (!view) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-arena-bg text-sm text-text-secondary">
        Connecting to table…
      </div>
    );
  }

  const displayView: SanitizedMatchView =
    introStage === 'live'
      ? view
      : {
        ...view,
        localHand: [],
        statusMessage:
          introStage === 'shuffle'
            ? 'Shuffling deck…'
            : introStage === 'deal'
              ? 'Dealing cards…'
              : 'Starting match…',
      };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-arena-bg">
      <GameArena
        arenaRef={arenaRef}
        view={displayView}
        selectedCardIds={selectedIds}
        pending={pending}
        interactionDisabled={introStage !== 'live'}
        transientEffects={transientEffects}
        feedbackMessage={feedback}
        onToggleCard={handleToggleCard}
        onClearSelection={() => {
          setSelectedIds([]);
          setFeedback(null);
        }}
        onSubmitCommand={handleSubmitCommand}
        onOpenSettings={() => {
          setSettingsOpen(true);
        }}
        onOpenHistory={() => {
          setHistoryOpen(true);
        }}
        onExit={() => {
          setExitOpen(true);
        }}
      />

      {introStage !== 'live' ? (
        <div
          data-testid="match-intro-overlay"
          data-intro-stage={introStage}
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-30"
        />
      ) : null}

      <HistoryDrawer
        open={historyOpen}
        entries={view.history}
        onClose={() => {
          setHistoryOpen(false);
        }}
      />

      {view.result ? (
        <MatchResultOverlay
          result={view.result}
          localPlayerId={view.localPlayerId}
          mode={mode}
          onPlayAgain={handlePlayAgain}
          onReturnLobby={
            mode === 'online'
              ? () => {
                void onlineSession.requestRematch().then(() => {
                  void navigate('/lobby');
                });
              }
              : undefined
          }
          onReturnHome={handleConfirmExit}
        />
      ) : null}

      <SettingsDialog
        open={settingsOpen}
        inMatch
        onClose={() => {
          setSettingsOpen(false);
        }}
      />

      {view.connectionStatus === 'reconnecting' ? (
        <ReconnectOverlay
          remainingMs={view.reconnectRemainingMs ?? 30_000}
          onRetry={() => {
            void onlineSession.tryReconnect();
          }}
          onLeave={handleConfirmExit}
        />
      ) : null}

      <ExitConfirmDialog
        open={exitOpen}
        mode={mode}
        onKeepPlaying={() => {
          setExitOpen(false);
        }}
        onConfirmLeave={handleConfirmExit}
      />
    </div>
  );
}
