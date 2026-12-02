import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  ArrowUpDown,
  History,
  LogOut,
  Maximize2,
  Minimize2,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  RANKS,
  SUITS,
  type GameCommand,
  type Rank,
  type SanitizedMatchView,
} from '@free-arena/contracts';
import { ArenaShell } from '../../components/layout/ResponsiveShell';
import { CardCountBadge, GameButton, StatusPill, TurnTimer } from '../../components/ui';
import {
  ArenaOrientationController,
  type ArenaDisplayState,
} from '../../platform/orientationController';
import { useReducedMotionPreference } from '../../platform/useReducedMotion';
import { FanHand } from '../cards';
import { ClaimDialog } from '../claims/ClaimDialog';
import { audioService, MotionLayer, type TransientEffect } from '../presentation';
import { ActionTray } from './ActionTray';
import { CenterPile } from './CenterPile';
import { solveArenaLayout } from './layoutSolver';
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

const RANK_ORDER = new Map(RANKS.map((r, i) => [r, i]));
const SUIT_ORDER = new Map(SUITS.map((s, i) => [s, i]));

/**
 * Shared Production Landscape Game Arena (M2).
 * Identical visual table, 2-8 hybrid seating, adaptive FanHand, CenterPile,
 * contextual ActionTray, TurnTimer, and fullscreen/landscape controller for
 * mock, offline CPU, and online multiplayer adapters.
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
  const [sortedByRank, setSortedByRank] = useState(false);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [dismissedPortraitPrompt, setDismissedPortraitPrompt] = useState(false);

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

  const activeSeat = view.seats.find((s) => s.id === view.activeSeatId) ?? null;
  const isLocalTurn = view.activeSeatId === view.localPlayerId;
  const isReconnecting = view.connectionStatus === 'reconnecting';
  const isTerminal =
    view.phase === 'MATCH_FINISHED' || view.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS';

  // Play a crisp subtle chime when the turn arrives on the local player
  const prevLocalTurnKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const turnKey = `${view.matchId}-${view.stateVersion}-${view.activeSeatId ?? ''}`;
    if (isLocalTurn && !isTerminal && !interactionDisabled && prevLocalTurnKeyRef.current !== turnKey) {
      if (prevLocalTurnKeyRef.current !== null) {
        audioService.play('select', `your-turn-${turnKey}`);
      }
      prevLocalTurnKeyRef.current = turnKey;
    } else if (!isLocalTurn) {
      prevLocalTurnKeyRef.current = turnKey;
    }
  }, [isLocalTurn, isTerminal, interactionDisabled, view.matchId, view.stateVersion, view.activeSeatId]);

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

        return (
          <div
            ref={arenaRef}
            data-testid="game-arena"
            data-layout-tier={layout.tier}
            style={{ width: `${layout.arenaWidth}px`, height: '100%' }}
            className="relative mx-auto flex flex-col justify-between overflow-hidden"
          >
            {/* 1. Minimal Top Controls (NO traditional navbar) */}
            <div
              data-testid="arena-top-bar"
              style={{ height: `${layout.topBarHeight}px` }}
              className="z-30 flex shrink-0 items-center justify-between gap-2 px-1"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                {view.roomCode ? (
                  <span className="rounded-full border border-gold/40 bg-[#12201A]/90 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.16em] text-gold-highlight shadow-sm">
                    {view.roomCode}
                  </span>
                ) : (
                  <span className="rounded-full border border-gold/35 bg-[#12201A]/90 px-2.5 py-0.5 text-[11px] font-semibold text-gold-highlight">
                    vs CPU
                  </span>
                )}
                {isLocalTurn && !isTerminal && !interactionDisabled ? (
                  <span
                    data-testid="your-turn-pill"
                    className="rounded-full border border-[#FFF1CC]/65 bg-gradient-to-r from-[#F0D69E] to-[#C69C58] px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.12em] text-[#141F17] uppercase shadow-[0_0_14px_rgba(229,197,139,0.42)]"
                  >
                    Your Turn
                  </span>
                ) : null}
                {view.isMock ? (
                  <span className="hidden rounded-full border border-gold/60 bg-trim-dark/80 px-2 py-0.5 text-[10px] font-semibold text-gold-highlight sm:inline-block">
                    MOCK
                  </span>
                ) : null}
                {view.turnDeadline ? (
                  <TurnTimer
                    remainingMs={view.turnDeadline.remainingMs}
                    durationMs={view.turnDeadline.durationMs}
                    label={isLocalTurn ? 'Your turn' : activeSeat?.name ?? 'Turn'}
                    compact={layout.tier === 'extreme' || layout.tier === 'compact'}
                    isLocalTurn={isLocalTurn && !interactionDisabled}
                    turnKey={`${view.matchId}-${view.stateVersion}-${view.turnDeadline.actorId}`}
                    className="!py-0.5"
                  />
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

            {/* Layer 2: Extended Emerald Oval Table (extends behind local FanHand; z-10) */}
            <OvalTable
              insetX={layout.ovalInsetX}
              top={layout.ovalTop}
              bottom={layout.ovalBottom}
            />

            {/* Layer 3 & 4: Upper-Middle Stage — 2-8 Hybrid Opponent Seats & Center Pile (z-20) */}
            <div
              data-testid="arena-stage"
              style={{ height: `${layout.stageHeight}px` }}
              className="relative z-20 flex min-h-0 w-full flex-1 items-center justify-center"
            >
              <div
                className={`relative mt-4 flex max-w-[82%] flex-col items-center justify-center ${view.challengeReveal ? 'z-30' : 'z-20'
                  }`}
              >
                <CenterPile
                  pileCount={view.pileCount}
                  activeRank={view.activeRank}
                  latestClaim={view.latestClaim}
                  challengeReveal={view.challengeReveal}
                  statusMessage={view.statusMessage}
                  localPlayerId={view.localPlayerId}
                  compact={layout.tier === 'extreme' || layout.tier === 'compact'}
                />
              </div>

              {layout.opponentSeats.map((placement) => {
                const seat = orderedOpponents[placement.opponentIndex];
                if (!seat) return null;
                const highlightRole =
                  view.challengeReveal?.challengerId === seat.id
                    ? 'challenger'
                    : view.challengeReveal?.claimantId === seat.id
                      ? 'claimant'
                      : null;
                return (
                  <PlayerSeat
                    key={seat.id}
                    seat={seat}
                    xPct={placement.xPct}
                    yPct={placement.yPct}
                    compact={placement.compact}
                    highlightRole={highlightRole}
                  />
                );
              })}
            </div>

            {/* 3. Bottom Interaction Band: Local Utilities + Adaptive FanHand + Contextual ActionTray */}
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
                  {/* Compact inline action + utility bar above fan on small viewports */}
                  <div className="flex items-center justify-between gap-1.5 px-1">
                    <div className="flex shrink-0 items-center gap-1">
                      <CardCountBadge count={displayedHand.length} compact />
                      <GameButton
                        variant="icon"
                        aria-label={sortedByRank ? 'Unsort hand' : 'Sort hand'}
                        onClick={() => {
                          setSortedByRank((v) => !v);
                        }}
                        className="!min-h-[36px] !min-w-[36px] !p-1.5"
                      >
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </GameButton>
                      <GameButton
                        variant="icon"
                        aria-label="Clear selection"
                        disabled={selectedCardIds.length === 0}
                        onClick={onClearSelection}
                        className="!min-h-[36px] !min-w-[36px] !p-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </GameButton>
                    </div>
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
                  {/* Compact integrated local utility strip aligned flush with lowered hand */}
                  {layout.arenaWidth >= 700 ? (
                    <div className="flex w-[74px] shrink-0 flex-col gap-0.5">
                      <div className="flex items-center justify-between rounded border border-border-subtle/70 bg-surface/75 px-1.5 py-0.5">
                        <span className="tabular-nums text-[10px] font-semibold text-text-primary">
                          {displayedHand.length}
                        </span>
                        <span
                          data-testid="selected-count"
                          aria-label={`${selectedCardIds.length} of ${view.legalActions.maxPlayCount} selected`}
                          className="tabular-nums text-[10px] font-semibold text-gold"
                        >
                          {selectedCardIds.length}/{view.legalActions.maxPlayCount}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <GameButton
                          variant={sortedByRank ? 'primary' : 'secondary'}
                          size="sm"
                          aria-label={sortedByRank ? 'Unsort hand' : 'Sort hand'}
                          onClick={() => {
                            setSortedByRank((v) => !v);
                          }}
                          className="!min-h-[28px] !min-w-0 !px-1 !py-0.5 !text-[10px] flex-1"
                        >
                          Sort
                        </GameButton>
                        <GameButton
                          variant="secondary"
                          size="sm"
                          aria-label="Clear selection"
                          disabled={selectedCardIds.length === 0}
                          onClick={onClearSelection}
                          className="!min-h-[28px] !min-w-0 !px-1 !py-0.5 !text-[10px] flex-1"
                        >
                          Clear
                        </GameButton>
                      </div>
                    </div>
                  ) : null}

                  {/* Bottom-center adaptive curved FanHand */}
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
