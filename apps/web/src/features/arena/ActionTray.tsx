import { ShieldAlert } from 'lucide-react';
import { formatRankQuantity, type LegalActionSet } from '@free-arena/contracts';
import { GameButton, StatusPill } from '../../components/ui';
import type { ActionTrayPlacement } from './layoutSolver';

export interface ActionTrayProps {
  legalActions: LegalActionSet;
  selectedCount: number;
  activeActorName: string | null;
  isLocalTurn: boolean;
  isReconnecting: boolean;
  isTerminal: boolean;
  pending: boolean;
  placement: ActionTrayPlacement;
  width: number;
  onPlayClick: () => void;
  onCallBluff: () => void;
  onPass: () => void;
}

/**
 * Contextual Gameplay Action Tray (GAME-RULES.md §13, UI-UX.md §5).
 * - Opening: Play N Cards -> opens 13-rank selector (no Pass or Call Bluff).
 * - Active fixed rank: Direct Play N [Rank], Call Bluff (if eligible), Pass.
 * - Final response (Option A): Call Bluff or Pass ONLY (no Play).
 * - Waiting / Reconnecting / Terminal: non-actionable status only.
 * - Never renders separate Truth/Bluff play buttons.
 */
export function ActionTray({
  legalActions,
  selectedCount,
  activeActorName,
  isLocalTurn,
  isReconnecting,
  isTerminal,
  pending,
  placement,
  width,
  onPlayClick,
  onCallBluff,
  onPass,
}: ActionTrayProps) {
  const isInline = placement === 'inline';

  if (isReconnecting) {
    return (
      <div
        data-testid="action-tray"
        className="flex items-center justify-center rounded-[var(--radius-panel)] border border-warning/50 bg-surface/90 px-3 py-2"
        style={isInline ? undefined : { width: `${width}px` }}
      >
        <StatusPill tone="warning">Reconnecting…</StatusPill>
      </div>
    );
  }

  if (isTerminal) {
    return (
      <div
        data-testid="action-tray"
        className="flex items-center justify-center rounded-[var(--radius-panel)] border border-border-subtle bg-surface/85 px-3 py-2 text-xs font-semibold text-text-secondary"
        style={isInline ? undefined : { width: `${width}px` }}
      >
        Match ended
      </div>
    );
  }

  const hasAnyLegalAction =
    legalActions.canPlay || legalActions.canCallBluff || legalActions.canPass;

  if (!isLocalTurn || !hasAnyLegalAction) {
    return (
      <div
        data-testid="action-tray"
        className="flex items-center justify-center rounded-[var(--radius-panel)] border border-border-subtle bg-surface/85 px-3 py-2 text-center text-xs font-medium text-text-secondary"
        style={isInline ? undefined : { width: `${width}px` }}
      >
        {activeActorName ? `Waiting for ${activeActorName}…` : 'Waiting…'}
      </div>
    );
  }

  const playLabel =
    selectedCount <= 0
      ? 'Select cards'
      : legalActions.lockedRank
        ? `Play ${formatRankQuantity(selectedCount, legalActions.lockedRank)}`
        : `Play ${selectedCount} ${selectedCount === 1 ? 'Card' : 'Cards'}`;

  const containerClasses = isInline
    ? 'flex w-full items-center justify-center gap-1.5'
    : 'flex flex-col justify-end gap-1';

  const isCompactSide = !isInline && width <= 124;
  const btnCompact = isInline
    ? '!min-h-[32px] !px-2 !py-0.5 !text-xs flex-1'
    : isCompactSide
      ? '!min-h-[32px] !px-2 !py-0.5 !text-xs w-full'
      : '!min-h-[40px] w-full';

  return (
    <div
      data-testid="action-tray"
      data-placement={placement}
      style={isInline ? undefined : { width: `${width}px` }}
      className={containerClasses}
    >
      {/* Final response Option A: Call Bluff or Pass ONLY (no Play) */}
      {legalActions.canPlay && !legalActions.isFinalResponse ? (
        <GameButton
          variant="primary"
          size={isInline ? 'sm' : 'md'}
          disabled={selectedCount === 0}
          pending={pending}
          onClick={onPlayClick}
          className={btnCompact}
        >
          {playLabel}
        </GameButton>
      ) : null}

      {legalActions.canCallBluff ? (
        <GameButton
          variant="challenge"
          size={isInline ? 'sm' : 'md'}
          pending={pending}
          iconLeft={<ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          onClick={onCallBluff}
          className={btnCompact}
        >
          Call Bluff
        </GameButton>
      ) : null}

      {legalActions.canPass ? (
        <GameButton
          variant="secondary"
          size={isInline ? 'sm' : 'md'}
          pending={pending}
          onClick={onPass}
          className={btnCompact}
        >
          Pass
        </GameButton>
      ) : null}
    </div>
  );
}
