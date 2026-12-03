import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  History,
  LogOut,
  Maximize2,
  Minimize2,
  Settings,
} from 'lucide-react';
import {
  RANKS,
  SUITS,
  type GameCommand,
  type Rank,
  type SanitizedMatchView,
} from '@free-arena/contracts';
import { ArenaShell } from '../../components/layout/ResponsiveShell';
import { GameButton, StatusPill } from '../../components/ui';
import {
  ArenaOrientationController,
  type ArenaDisplayState,
} from '../../platform/orientationController';
import { useReducedMotionPreference } from '../../platform/useReducedMotion';
import { useAppFlowStore } from '../../stores/appFlowStore';
import { FanHand } from '../cards';
import { ClaimDialog } from '../claims/ClaimDialog';
import { audioService, MOTION_EASING, MotionLayer, type TransientEffect } from '../presentation';
import { ActionTray } from './ActionTray';
import { CenterPile } from './CenterPile';
import { solveArenaLayout } from './layoutSolver';
import { LocalPlayerHud } from './LocalPlayerHud';
import { OvalTable } from './OvalTable';
import { PlayerSeat } from './PlayerSeat';
import { RotatePrompt } from './RotatePrompt';

export interface GameArenaProps {
  view: SanitizedMatchView;
  selectedCardIds: readonly string[];
  pending: boolean;
  feedbackMessage?: string | null;
  onToggleCard: (cardId: string) => void;
  onClearSelection: () => void;
  onSubmitCommand: (command: GameCommand) => void;
  onOpenSettings?: () => void;
  onOpenHistory?: () => void;
  onExit?: () => void;
  /** Disable portrait rotate prompt during automated portrait-to-landscape checks if needed */
  suppressRotatePrompt?: boolean;
  /** Bounded transient presentation effects rendered in MotionLayer */
  transientEffects?: readonly TransientEffect[];
  /** Ref attached to the measured game-arena container for anchor calculations */
  arenaRef?: RefObject<HTMLDivElement | null>;
  /** Disable gameplay interaction during intro presentation phases (countdown/shuffle/deal) */
  interactionDisabled?: boolean;
}

interface TurnAnnouncement {
  key: string;
  headline: string;
  subtext: string;
  tone: 'gold' | 'warning';
}

const RANK_ORDER = new Map(RANKS.map((r, i) => [r, i]));
const SUIT_ORDER = new Map(SUITS.map((s, i) => [s, i]));

/**
 * Shared Production Landscape Game Arena (tableUI.md, New_Game_rules.md).
 * Identical visual table, 2–8 hybrid seating with integrated circular turn timers,
 * LocalPlayerHud, Central Claim HUD, adaptive FanHand, contextual ActionTray,
 * and fullscreen/landscape controller for mock, offline CPU, and online adapters.
 */
export function GameArena({
  view,
  selectedCardIds,
  pending,
  feedbackMessage,
  onToggleCard,
  onClearSelection,
  onSubmitCommand,
  onOpenSettings,
  onOpenHistory,
  onExit,
  suppressRotatePrompt = false,
  transientEffects = [],
  arenaRef,
  interactionDisabled = false,
}: GameArenaProps) {
  const reducedMotion = useReducedMotionPreference();
  const cpuDifficulty = useAppFlowStore((s) => s.cpuConfig.difficulty);
  const [sortedByRank, setSortedByRank] = useState(false);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [dismissedPortraitPrompt, setDismissedPortraitPrompt] = useState(false);
  const [turnAnnouncement, setTurnAnnouncement] = useState<TurnAnnouncement | null>(null);
  const [recentPassedSeatId, setRecentPassedSeatId] = useState<string | null>(null);

  const orientationControllerRef = useRef<ArenaOrientationController | null>(null);
  orientationControllerRef.current ??= new ArenaOrientationController();
  const [displayState, setDisplayState] = useState<ArenaDisplayState>(() =>
    orientationControllerRef.current
      ? orientationControllerRef.current.getState()
      : new ArenaOrientationController().getState(),
  );

  // Release app-owned fullscreen/orientation locks when leaving the arena
  useEffect(() => {
    const controller = orientationControllerRef.current;
    const syncFullscreen = () => {
      if (controller) setDisplayState(controller.getState());
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      void controller?.releaseOnExit();
    };
  }, []);

  // Close stale opening claim dialog if turn/phase/eligibility changes
  const canOpenClaimDialog =
    view.legalActions.canPlay &&
    view.legalActions.canChooseOpeningRank &&
    !view.legalActions.isFinalResponse &&
    view.activeSeatId === view.localPlayerId;

  const isClaimOpen = claimDialogOpen && canOpenClaimDialog && selectedCardIds.length > 0;

  // Preserve physical card IDs when sorting locally
  const displayedHand = useMemo(() => {
    if (!sortedByRank) return view.localHand;
    return [...view.localHand].sort((a, b) => {
      const rankDiff = (RANK_ORDER.get(a.rank) ?? 0) - (RANK_ORDER.get(b.rank) ?? 0);
      if (rankDiff !== 0) return rankDiff;
      const suitDiff = (SUIT_ORDER.get(a.suit) ?? 0) - (SUIT_ORDER.get(b.suit) ?? 0);
      if (suitDiff !== 0) return suitDiff;
      return a.id.localeCompare(b.id);
    });
  }, [view.localHand, sortedByRank]);

  const selectedCardObjects = useMemo(() => {
    const set = new Set(selectedCardIds);
    return displayedHand.filter((c) => set.has(c.id));
  }, [displayedHand, selectedCardIds]);

  // Order opponents in exact cyclic clockwise turn order starting after local player
  const orderedOpponents = useMemo(() => {
    const localIdx = view.seats.findIndex((s) => s.id === view.localPlayerId);
    if (localIdx < 0) return view.seats.filter((s) => !s.isLocal);
    const result = [];
    for (let offset = 1; offset < view.seats.length; offset += 1) {
      const seat = view.seats[(localIdx + offset) % view.seats.length];
      if (seat && seat.id !== view.localPlayerId) {
        result.push(seat);
      }
    }
    return result;
  }, [view.seats, view.localPlayerId]);

  const localSeat = view.seats.find((s) => s.id === view.localPlayerId) ?? null;
  const activeSeat = view.seats.find((s) => s.id === view.activeSeatId) ?? null;
  const isLocalTurn = view.activeSeatId === view.localPlayerId;
  const isReconnecting = view.connectionStatus === 'reconnecting';
  const isTerminal =
    view.phase === 'MATCH_FINISHED' || view.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS';

  // Authoritative turn identity (changes only on actual turn/state transition, never on rerender)
  const activeTurnKey = `${view.matchId}-${view.stateVersion}-${view.activeSeatId ?? ''}`;

  // Play crisp turn-arrival chime & brief non-blocking YOUR TURN / FINAL CLAIM banner (tableUI.md §10)
  const prevTurnKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (isTerminal || interactionDisabled || isReconnecting) {
      setTurnAnnouncement(null);
      return;
    }

    if (prevTurnKeyRef.current === activeTurnKey) {
      return;
    }
    const isInitialMount = prevTurnKeyRef.current === null;
    prevTurnKeyRef.current = activeTurnKey;

    if (!isLocalTurn || view.challengeReveal) {
      setTurnAnnouncement(null);
      return;
    }

    if (!isInitialMount) {
      audioService.play('select', `your-turn-${activeTurnKey}`);
    }

    const nextAnnouncement: TurnAnnouncement = view.legalActions.isFinalResponse
      ? {
          key: activeTurnKey,
          headline: 'FINAL CLAIM',
          subtext: 'Call Bluff or Pass',
          tone: 'warning',
        }
      : view.legalActions.canChooseOpeningRank
        ? {
            key: activeTurnKey,
            headline: 'YOUR TURN',
            subtext: 'Choose any rank',
            tone: 'gold',
          }
        : {
            key: activeTurnKey,
            headline: 'YOUR TURN',
            subtext: 'Select your cards',
            tone: 'gold',
          };

    setTurnAnnouncement(nextAnnouncement);
  }, [
    activeTurnKey,
    isLocalTurn,
    isTerminal,
    interactionDisabled,
    isReconnecting,
    view.challengeReveal,
    view.legalActions.isFinalResponse,
    view.legalActions.canChooseOpeningRank,
  ]);

  // Dedicated auto-dismiss timer for turnAnnouncement (StrictMode-safe)
  useEffect(() => {
    if (!turnAnnouncement) return;
    const keyToClear = turnAnnouncement.key;
    const timer = setTimeout(
      () => {
        setTurnAnnouncement((curr) => (curr?.key === keyToClear ? null : curr));
      },
      reducedMotion ? 550 : 850,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [turnAnnouncement, reducedMotion]);

  // Track most recent passing seat for 1.8s so both the passer and all other players see a seat PASSED cue
  const lastHistoryEntry = view.history[view.history.length - 1] ?? null;
  const lastHandledPassHistoryIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!lastHistoryEntry) {
      setRecentPassedSeatId(null);
      return;
    }

    if (lastHistoryEntry.kind !== 'pass' && lastHistoryEntry.kind !== 'auto_pass') {
      // Clear lingering pass badge as soon as a new claim, challenge, or round discard occurs
      if (
        lastHistoryEntry.kind === 'claim' ||
        lastHistoryEntry.kind === 'challenge_true' ||
        lastHistoryEntry.kind === 'challenge_false' ||
        lastHistoryEntry.kind === 'all_pass_discard'
      ) {
        setRecentPassedSeatId(null);
      }
      return;
    }

    if (lastHandledPassHistoryIdRef.current === lastHistoryEntry.id) {
      return;
    }
    lastHandledPassHistoryIdRef.current = lastHistoryEntry.id;

    const actorName = lastHistoryEntry.actorName;
    const matchedSeat = actorName
      ? view.seats.find((s) => s.name === actorName) ?? null
      : null;
    if (!matchedSeat) return;

    setRecentPassedSeatId(matchedSeat.id);
  }, [lastHistoryEntry, view.seats]);

  // Dedicated auto-clear timer for recentPassedSeatId (3s, StrictMode-safe)
  useEffect(() => {
    if (!recentPassedSeatId) return;
    const seatToClear = recentPassedSeatId;
    const timer = setTimeout(() => {
      setRecentPassedSeatId((curr) => (curr === seatToClear ? null : curr));
    }, 3_000);
    return () => {
      clearTimeout(timer);
    };
  }, [recentPassedSeatId]);

  // Combine history-based recent passer with active MotionLayer pass_badge effect
  const activePassEffectSeatId =
    transientEffects.find((e) => e.kind === 'pass_badge')?.actorId ?? null;
  const justPassedSeatId = activePassEffectSeatId ?? recentPassedSeatId;

  const hasMotionAnnouncement = transientEffects.some(
    (e) =>
      e.kind === 'table_announcement' ||
      e.kind === 'bluff_called' ||
      e.kind === 'new_round' ||
      e.kind === 'countdown' ||
      e.kind === 'shuffle' ||
      e.kind === 'deal',
  );

  const handlePlayTrigger = () => {
    if (selectedCardIds.length === 0 || pending) return;
    if (view.legalActions.canChooseOpeningRank && view.legalActions.lockedRank === null) {
      setClaimDialogOpen(true);
      return;
    }
    if (view.legalActions.lockedRank) {
      onSubmitCommand({
        type: 'PLAY_CARDS',
        cardIds: [...selectedCardIds],
        claimedRank: view.legalActions.lockedRank,
        actionId: `play-${Date.now()}`,
        expectedVersion: view.stateVersion,
      });
    }
  };

  const handleConfirmOpeningRank = (rank: Rank) => {
    setClaimDialogOpen(false);
    onSubmitCommand({
      type: 'PLAY_CARDS',
      cardIds: [...selectedCardIds],
      claimedRank: rank,
      actionId: `open-${Date.now()}`,
      expectedVersion: view.stateVersion,
    });
  };

  const handleCallBluff = () => {
    if (pending) return;
    onSubmitCommand({
      type: 'CALL_BLUFF',
      actionId: `bluff-${Date.now()}`,
      expectedVersion: view.stateVersion,
    });
  };

  const handlePass = () => {
    if (pending) return;
    onSubmitCommand({
      type: 'PASS',
      actionId: `pass-${Date.now()}`,
      expectedVersion: view.stateVersion,
    });
  };

  const handleFullscreenToggle = () => {
    const controller = orientationControllerRef.current;
    if (!controller) return;
    if (displayState.isFullscreen) {
      void controller.releaseOnExit().then(() => {
        setDisplayState(controller.getState());
      });
    } else {
      void controller.enterImmersiveLandscape().then((next) => {
        setDisplayState(next);
      });
    }
  };

  return (
    <ArenaShell className="select-none">
      {(bounds) => {
        const layout = solveArenaLayout(
          bounds.width,
          bounds.height,
          view.seats.length,
          displayedHand.length,
        );
        const showRotateOverlay =
          !suppressRotatePrompt &&
          !dismissedPortraitPrompt &&
          !bounds.isLandscape &&
          bounds.width < 600;

        const isCompactBar = layout.tier === 'extreme' || layout.tier === 'compact';
        const showTurnBanner = Boolean(
          turnAnnouncement && !hasMotionAnnouncement && !view.challengeReveal && !isTerminal,
        );

        const modePillText =
          view.mode === 'online'
            ? isCompactBar
              ? `${view.roomCode ?? 'ONLINE'} · ${view.seats.length}P`
              : `MULTIPLAYER · ${view.seats.length} PLAYERS`
            : !isCompactBar && !view.isMock
              ? `VS CPU · ${cpuDifficulty.toUpperCase()}`
              : 'VS CPU';

        return (
          <div
            ref={arenaRef}
            data-testid="game-arena"
            data-layout-tier={layout.tier}
            style={{ width: `${layout.arenaWidth}px`, height: '100%' }}
            className="relative mx-auto flex flex-col justify-between overflow-hidden"
          >
            {/* 1. Minimal Top Bar — Mode Pill on left, Utility Icons on right (NO duplicate Your Turn / horizontal timer) */}
            <div
              data-testid="arena-top-bar"
              style={{ height: `${layout.topBarHeight}px` }}
              className="z-30 flex shrink-0 items-center justify-between gap-2 px-1"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  data-testid="arena-mode-pill"
                  style={{ fontFamily: 'var(--font-ui)' }}
                  className="truncate rounded-full border border-[#365440] bg-[#0B2117]/92 px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.08em] text-[#D6B77B] uppercase shadow-sm"
                >
                  {modePillText}
                </span>
                {view.mode === 'online' && view.roomCode && !isCompactBar ? (
                  <span className="rounded-full border border-[#D6B77B]/40 bg-[#0B2117]/92 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#FFF8E7]">
                    {view.roomCode}
                  </span>
                ) : null}
                {view.isMock ? (
                  <span className="hidden rounded-full border border-[#D6B77B]/55 bg-trim-dark/80 px-2 py-0.5 text-[10px] font-semibold text-[#D6B77B] sm:inline-block">
                    MOCK
                  </span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {feedbackMessage ? (
                  <StatusPill tone="warning" className="!py-0.5 !text-[11px]">
                    {feedbackMessage}
                  </StatusPill>
                ) : null}
                {onOpenHistory && layout.tier !== 'extreme' ? (
                  <GameButton
                    variant="icon"
                    aria-label="Game history"
                    onClick={onOpenHistory}
                    className="!min-h-[34px] !min-w-[34px] !p-1.5"
                  >
                    <History className="h-4 w-4" aria-hidden="true" />
                  </GameButton>
                ) : null}
                {onOpenSettings ? (
                  <GameButton
                    variant="icon"
                    aria-label="Settings"
                    onClick={onOpenSettings}
                    className="!min-h-[34px] !min-w-[34px] !p-1.5"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                  </GameButton>
                ) : null}
                {displayState.fullscreenSupported && layout.tier !== 'spacious' ? (
                  <GameButton
                    variant="icon"
                    aria-label={displayState.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    onClick={handleFullscreenToggle}
                    className="!min-h-[34px] !min-w-[34px] !p-1.5"
                  >
                    {displayState.isFullscreen ? (
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </GameButton>
                ) : null}
                {onExit ? (
                  <GameButton
                    variant="icon"
                    aria-label="Exit game"
                    onClick={onExit}
                    className="!min-h-[34px] !min-w-[34px] !p-1.5"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </GameButton>
                ) : null}
              </div>
            </div>

            {/* Layer 2: Preserved Extended Emerald Oval Table with BLUFF MASTER branding (z-10) */}
            <OvalTable
              insetX={layout.ovalInsetX}
              top={layout.ovalTop}
              bottom={layout.ovalBottom}
            />

            {/* Layer 3 & 4: Upper-Middle Stage — 2–8 Hybrid Opponent Seats & Central Claim HUD (z-20) */}
            <div
              data-testid="arena-stage"
              style={{ height: `${layout.stageHeight}px` }}
              className="relative z-20 flex min-h-0 w-full flex-1 items-center justify-center"
            >
              {/* Transient non-blocking YOUR TURN / FINAL CLAIM cue (tableUI.md §10) */}
              <AnimatePresence>
                {showTurnBanner && turnAnnouncement ? (
                  <motion.div
                    key={turnAnnouncement.key}
                    data-testid="turn-announcement-banner"
                    aria-live="polite"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: reducedMotion ? 0.08 : 0.18, ease: MOTION_EASING.easeOut }}
                    className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center rounded-[var(--radius-panel)] border bg-[#0B2117]/95 px-4 py-1 text-center shadow-[0_6px_22px_rgba(0,0,0,0.58)] ${
                      layout.tier === 'spacious' ? 'top-[24%]' : 'top-[52%]'
                    } ${
                      turnAnnouncement.tone === 'warning'
                        ? 'border-[#E5A84B]/85'
                        : 'border-[#D6B77B]/85'
                    }`}
                  >
                    <span
                      style={{ fontFamily: 'var(--font-hud)' }}
                      className={`text-sm font-extrabold leading-none tracking-[0.14em] uppercase whitespace-nowrap ${
                        turnAnnouncement.tone === 'warning' ? 'text-[#E5A84B]' : 'text-[#D6B77B]'
                      }`}
                    >
                      {turnAnnouncement.headline}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-[#FFF8E7] whitespace-nowrap">
                      {turnAnnouncement.subtext}
                    </span>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <div
                className={`relative flex max-w-[82%] flex-col items-center justify-center ${
                  view.challengeReveal
                    ? layout.tier === 'spacious'
                      ? 'z-30 mt-5'
                      : layout.stageHeight < 195
                        ? 'z-30 mt-6'
                        : 'z-30 mt-9'
                    : layout.tier === 'spacious'
                      ? 'z-20 mt-4'
                      : layout.stageHeight < 195
                        ? 'z-20 mt-5'
                        : 'z-20 mt-8'
                }`}
              >
                <CenterPile
                  pileCount={view.pileCount}
                  activeRank={view.activeRank}
                  latestClaim={view.latestClaim}
                  challengeReveal={view.challengeReveal}
                  statusMessage={view.statusMessage}
                  localPlayerId={view.localPlayerId}
                  isLocalTurn={isLocalTurn && !isTerminal && !interactionDisabled}
                  activeActorName={activeSeat?.name ?? null}
                  compact={layout.tier !== 'spacious'}
                  ultraCompact={layout.stageHeight < 195}
                />
              </div>

              {/* Subtle printed-felt table watermark — fixed position, larger & more faded, never shifts */}
              {!view.challengeReveal ? (
                <span
                  data-testid="table-branding"
                  aria-hidden="true"
                  style={{ fontFamily: 'var(--font-brand)' }}
                  className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 select-none whitespace-nowrap font-black text-[#D6B77B]/[0.13] uppercase drop-shadow-[0_1px_0_rgba(0,0,0,0.35)] ${
                    layout.stageHeight < 195
                      ? 'bottom-[18px] text-[10px] tracking-[0.24em]'
                      : layout.tier === 'spacious'
                        ? 'bottom-[28px] text-lg tracking-[0.34em]'
                        : 'bottom-[22px] text-[13px] tracking-[0.28em]'
                  }`}
                >
                  ♠ BLUFF MASTER · BY JATIN
                </span>
              ) : null}

              {/* Centered YOUR TURN pill tucked cleanly ~2 felt squares above local cards */}
              {isLocalTurn && !isTerminal && !interactionDisabled && !view.challengeReveal ? (
                <div
                  className={`pointer-events-none absolute inset-x-0 z-25 flex justify-center ${
                    layout.stageHeight < 195
                      ? 'bottom-0'
                      : layout.tier === 'spacious'
                        ? '-bottom-2.5'
                        : '-bottom-1'
                  }`}
                >
                  <span
                    data-testid="your-turn-pill"
                    style={{ fontFamily: 'var(--font-hud)' }}
                    className={`rounded-full border border-[#FFF1CC]/75 bg-gradient-to-r from-[#F0D69E] via-[#DFBE7B] to-[#C69C58] font-extrabold leading-none tracking-[0.14em] text-[#141F17] uppercase shadow-[0_0_16px_rgba(214,183,123,0.42),0_4px_12px_rgba(0,0,0,0.45)] ${
                      layout.stageHeight < 195
                        ? 'px-3 py-0.5 text-[10px]'
                        : layout.tier === 'spacious'
                          ? 'px-4 py-1 text-xs'
                          : 'px-3.5 py-0.5 text-[11px]'
                    }`}
                  >
                    YOUR TURN
                  </span>
                </div>
              ) : null}

              {layout.opponentSeats.map((placement) => {
                const seat = orderedOpponents[placement.opponentIndex];
                if (!seat) return null;
                const highlightRole =
                  view.challengeReveal?.challengerId === seat.id
                    ? 'challenger'
                    : view.challengeReveal?.claimantId === seat.id
                      ? 'claimant'
                      : null;
                const seatDeadline =
                  seat.isActiveTurn && !isTerminal && !interactionDisabled
                    ? view.turnDeadline
                    : null;
                return (
                  <PlayerSeat
                    key={seat.id}
                    seat={seat}
                    xPct={placement.xPct}
                    yPct={placement.yPct}
                    zone={placement.zone}
                    compact={placement.compact}
                    highlightRole={highlightRole}
                    turnDeadline={seatDeadline}
                    turnKey={activeTurnKey}
                    reducedMotion={reducedMotion}
                    justPassed={justPassedSeatId === seat.id}
                  />
                );
              })}
            </div>

            {/* 3. Bottom Interaction Band: LocalPlayerHud + Preserved Adaptive FanHand + Contextual ActionTray */}
            <div
              data-testid="arena-bottom-band"
              className={
                layout.actionTrayPlacement === 'inline'
                  ? 'z-30 flex shrink-0 flex-col gap-0.5'
                  : 'z-30 flex shrink-0 items-end justify-between gap-2'
              }
            >
              {layout.actionTrayPlacement === 'inline' ? (
                <>
                  {/* Compact inline local HUD + action bar above fan on small viewports */}
                  <div className="flex items-center justify-between gap-1.5 px-1">
                    <LocalPlayerHud
                      playerName={localSeat?.name ?? 'You'}
                      cardCount={displayedHand.length}
                      selectedCount={selectedCardIds.length}
                      maxPlayCount={view.legalActions.maxPlayCount}
                      isLocalTurn={isLocalTurn && !interactionDisabled}
                      isTerminal={isTerminal}
                      turnDeadline={
                        isLocalTurn && !isTerminal && !interactionDisabled
                          ? view.turnDeadline
                          : null
                      }
                      turnKey={activeTurnKey}
                      sortedByRank={sortedByRank}
                      justPassed={justPassedSeatId === view.localPlayerId}
                      reducedMotion={reducedMotion}
                      variant="inline"
                      onToggleSort={() => {
                        setSortedByRank((v) => !v);
                      }}
                      onClearSelection={onClearSelection}
                    />
                    <div className="min-w-0 flex-1">
                      <ActionTray
                        legalActions={view.legalActions}
                        selectedCount={selectedCardIds.length}
                        activeActorName={activeSeat?.name ?? null}
                        isLocalTurn={isLocalTurn && !interactionDisabled}
                        isReconnecting={isReconnecting}
                        isTerminal={isTerminal}
                        pending={pending || interactionDisabled}
                        placement="inline"
                        width={layout.actionTrayWidth}
                        onPlayClick={handlePlayTrigger}
                        onCallBluff={handleCallBluff}
                        onPass={handlePass}
                      />
                    </div>
                  </div>
                  <div className="w-full min-w-0">
                    <FanHand
                      cards={displayedHand}
                      selectedIds={selectedCardIds}
                      onToggleCard={onToggleCard}
                      geometry={layout.fan}
                      disabled={isReconnecting || isTerminal || interactionDisabled}
                      emptyLabel={
                        view.phase === 'FINAL_CLAIM_PENDING'
                          ? '0 cards · Provisional final claim pending'
                          : 'No cards in hand'
                      }
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Integrated Local Player Identity HUD + Circular Timer + Sort/Clear (bottom-left) */}
                  <LocalPlayerHud
                    playerName={localSeat?.name ?? 'You'}
                    cardCount={displayedHand.length}
                    selectedCount={selectedCardIds.length}
                    maxPlayCount={view.legalActions.maxPlayCount}
                    isLocalTurn={isLocalTurn && !interactionDisabled}
                    isTerminal={isTerminal}
                    turnDeadline={
                      isLocalTurn && !isTerminal && !interactionDisabled
                        ? view.turnDeadline
                        : null
                    }
                    turnKey={activeTurnKey}
                    sortedByRank={sortedByRank}
                    justPassed={justPassedSeatId === view.localPlayerId}
                    reducedMotion={reducedMotion}
                    variant="side"
                    width={layout.localHudWidth}
                    onToggleSort={() => {
                      setSortedByRank((v) => !v);
                    }}
                    onClearSelection={onClearSelection}
                  />

                  {/* Bottom-center adaptive curved FanHand (strictly preserved) */}
                  <div className="min-w-0 flex-1">
                    <FanHand
                      cards={displayedHand}
                      selectedIds={selectedCardIds}
                      onToggleCard={onToggleCard}
                      geometry={layout.fan}
                      disabled={isReconnecting || isTerminal || interactionDisabled}
                      emptyLabel={
                        view.phase === 'FINAL_CLAIM_PENDING'
                          ? '0 cards · Provisional final claim pending'
                          : 'No cards in hand'
                      }
                    />
                  </div>

                  {/* Contextual side ActionTray */}
                  <div className="shrink-0">
                    <ActionTray
                      legalActions={view.legalActions}
                      selectedCount={selectedCardIds.length}
                      activeActorName={activeSeat?.name ?? null}
                      isLocalTurn={isLocalTurn && !interactionDisabled}
                      isReconnecting={isReconnecting}
                      isTerminal={isTerminal}
                      pending={pending || interactionDisabled}
                      placement="side"
                      width={layout.actionTrayWidth}
                      onPlayClick={handlePlayTrigger}
                      onCallBluff={handleCallBluff}
                      onPass={handlePass}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Bounded transient motion layer (z-35: above table/hand, below dialogs) */}
            <MotionLayer effects={transientEffects} reducedMotion={reducedMotion} />

            {/* Opening 13-rank claim modal */}
            <ClaimDialog
              open={isClaimOpen}
              selectedCards={selectedCardObjects}
              turnDeadline={view.turnDeadline}
              pending={pending}
              onCancel={() => {
                setClaimDialogOpen(false);
              }}
              onConfirm={handleConfirmOpeningRank}
            />

            {/* Portrait mobile fallback */}
            {showRotateOverlay ? (
              <RotatePrompt
                fullscreenSupported={displayState.fullscreenSupported}
                statusNote={displayState.lastError}
                onRequestFullscreen={handleFullscreenToggle}
                onContinueInBrowser={() => {
                  setDismissedPortraitPrompt(true);
                }}
                onExit={onExit}
              />
            ) : null}
          </div>
        );
      }}
    </ArenaShell>
  );
}
