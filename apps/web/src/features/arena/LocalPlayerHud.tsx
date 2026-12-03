import { ArrowUpDown, Trash2 } from 'lucide-react';
import type { TurnDeadline } from '@free-arena/contracts';
import { CircularTurnTimer, GameButton, resolveTimerUrgency } from '../../components/ui';

export interface LocalPlayerHudProps {
  playerName: string;
  cardCount: number;
  selectedCount: number;
  maxPlayCount: number;
  isLocalTurn: boolean;
  isTerminal: boolean;
  turnDeadline: TurnDeadline | null;
  turnKey: string;
  sortedByRank: boolean;
  justPassed: boolean;
  reducedMotion: boolean;
  /** 'side' for bottom-left stacked HUD (>=600px side-tray), 'inline' for compact bar (<600px / extreme) */
  variant: 'side' | 'inline';
  width?: number;
  onToggleSort: () => void;
  onClearSelection: () => void;
}

/**
 * Integrated Local Player Identity HUD (tableUI.md §7 & §8).
 * - Active local turn: Circular authoritative countdown + unmistakable YOUR TURN indicator + single card count.
 * - Inactive local turn: Clean #0B2117 identity card + single card count (plus brief PASSED cue right after passing).
 * - Integrates Sort/Clear controls cleanly without shrinking or covering the FanHand.
 */
export function LocalPlayerHud({
  playerName,
  cardCount,
  selectedCount,
  maxPlayCount,
  isLocalTurn,
  isTerminal,
  turnDeadline,
  turnKey,
  sortedByRank,
  justPassed,
  reducedMotion,
  variant,
  width = 92,
  onToggleSort,
  onClearSelection,
}: LocalPlayerHudProps) {
  const hasActiveDeadline = isLocalTurn && !isTerminal && turnDeadline !== null;
  const remainingSeconds = hasActiveDeadline
    ? Math.ceil(Math.max(0, Math.min(turnDeadline.remainingMs, turnDeadline.durationMs)) / 1000)
    : 0;
  const urgency = resolveTimerUrgency(remainingSeconds);
  const displayName = playerName.trim().toLowerCase() === 'you' ? 'YOU' : playerName;
  const cardText = `${cardCount} ${cardCount === 1 ? 'card' : 'cards'}`;

  if (variant === 'inline') {
    return (
      <div
        data-testid="local-player-hud"
        data-local-turn={isLocalTurn && !isTerminal ? 'true' : 'false'}
        className="flex shrink-0 items-center gap-1"
      >
        {hasActiveDeadline ? (
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[#D6B77B]/85 bg-[#0B2117]/95 px-1.5 py-0.5 shadow-[0_0_12px_rgba(214,183,123,0.28)]">
            <CircularTurnTimer
              remainingMs={turnDeadline.remainingMs}
              durationMs={turnDeadline.durationMs}
              size={28}
              strokeWidth={2.5}
              label="Your turn"
              isLocalTurn
              turnKey={turnKey}
              reducedMotion={reducedMotion}
            />
            <div className="flex flex-col leading-none">
              <span
                style={{ fontFamily: 'var(--font-ui)' }}
                className="text-[10px] font-semibold text-[#FFF8E7]"
              >
                {displayName}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tabular-nums text-[#A9BCB0]">
                {cardCount}
                {selectedCount > 0 ? (
                  <span data-testid="selected-count" className="ml-1 text-[#D6B77B]">
                    · {selectedCount}/{maxPlayCount}
                  </span>
                ) : null}
              </span>
            </div>
          </div>
        ) : (
          <div
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2 py-1 text-[10px] font-semibold ${
              justPassed
                ? 'border-[#E5A84B]/80 bg-[#13291F]/95 text-[#F2D399]'
                : 'border-[#365440] bg-[#0B2117]/90 text-[#A9BCB0]'
            }`}
          >
            <span className="max-w-[52px] truncate text-[#FFF8E7]">
              {justPassed ? 'PASSED' : displayName}
            </span>
            <span className="tabular-nums">{cardCount}</span>
          </div>
        )}

        <GameButton
          variant={sortedByRank ? 'primary' : 'icon'}
          aria-label={sortedByRank ? 'Unsort hand' : 'Sort hand'}
          onClick={onToggleSort}
          className="!min-h-[34px] !min-w-[34px] !p-1.5"
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
        </GameButton>
        <GameButton
          variant="icon"
          aria-label="Clear selection"
          disabled={selectedCount === 0}
          onClick={onClearSelection}
          className="!min-h-[34px] !min-w-[34px] !p-1.5"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </GameButton>
      </div>
    );
  }

  const isTight = width <= 82;

  return (
    <div
      data-testid="local-player-hud"
      data-local-turn={isLocalTurn && !isTerminal ? 'true' : 'false'}
      style={{ width: `${width}px` }}
      className="flex shrink-0 flex-col gap-1"
    >
      {/* Identity + Authoritative Circular Turn Timer Card */}
      <div
        className={[
          'flex flex-col items-center rounded-[var(--radius-panel)] border text-center transition-[border-color,box-shadow,background-color] duration-200',
          isTight ? 'gap-0.5 px-1.5 py-1.5' : 'gap-1 px-2 py-2',
          isLocalTurn && !isTerminal
            ? urgency === 'critical'
              ? 'border-[#E56754]/90 bg-[#0B2117]/96 shadow-[0_0_20px_rgba(229,103,84,0.34),0_6px_18px_rgba(0,0,0,0.48)]'
              : 'border-[#D6B77B]/90 bg-[#0B2117]/96 shadow-[0_0_20px_rgba(214,183,123,0.3),0_6px_18px_rgba(0,0,0,0.48)]'
            : justPassed
              ? 'border-[#E5A84B]/80 bg-[#13291F]/95 shadow-[0_0_14px_rgba(229,168,75,0.25)]'
              : 'border-[#365440] bg-[#0B2117]/90 shadow-[0_4px_14px_rgba(0,0,0,0.38)]',
        ].join(' ')}
      >
        {hasActiveDeadline ? (
          <CircularTurnTimer
            remainingMs={turnDeadline.remainingMs}
            durationMs={turnDeadline.durationMs}
            size={isTight ? 38 : 46}
            strokeWidth={isTight ? 3 : 3.5}
            label="Your turn"
            isLocalTurn
            turnKey={turnKey}
            reducedMotion={reducedMotion}
          />
        ) : (
          <>
            <span
              title={playerName}
              style={{ fontFamily: 'var(--font-ui)' }}
              className={`max-w-full truncate font-semibold leading-tight tracking-wide text-[#FFF8E7] ${
                isTight ? 'text-[11px]' : 'text-xs'
              }`}
            >
              {displayName}
            </span>
            {justPassed ? (
              <span
                data-testid="local-passed-badge"
                style={{ fontFamily: 'var(--font-hud)' }}
                className="rounded border border-[#E5A84B]/75 bg-[#E5A84B]/18 px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-[0.1em] text-[#F2D399] uppercase"
              >
                PASSED
              </span>
            ) : null}
          </>
        )}

        {/* Single card count (plus compact selection ratio only while selecting, never wrapping) */}
        <div
          style={{ fontFamily: 'var(--font-ui)' }}
          className={`flex items-center justify-center gap-1 whitespace-nowrap font-semibold leading-none tabular-nums text-[#A9BCB0] ${
            isTight ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          <span>{isTight || (selectedCount > 0 && width < 104) ? `${cardCount}` : cardText}</span>
          {selectedCount > 0 ? (
            <span
              data-testid="selected-count"
              aria-label={`${selectedCount} of ${maxPlayCount} selected`}
              className="text-[#D6B77B]"
            >
              · {selectedCount}/{maxPlayCount}
            </span>
          ) : null}
        </div>
      </div>

      {/* Sort / Clear hand controls directly beneath local HUD */}
      <div className="flex gap-1">
        <GameButton
          variant={sortedByRank ? 'primary' : 'secondary'}
          size="sm"
          aria-label={sortedByRank ? 'Unsort hand' : 'Sort hand'}
          onClick={onToggleSort}
          className="!min-h-[28px] !min-w-0 !px-1 !py-0.5 !text-[10px] flex-1"
        >
          Sort
        </GameButton>
        <GameButton
          variant="secondary"
          size="sm"
          aria-label="Clear selection"
          disabled={selectedCount === 0}
          onClick={onClearSelection}
          className="!min-h-[28px] !min-w-0 !px-1 !py-0.5 !text-[10px] flex-1"
        >
          Clear
        </GameButton>
      </div>
    </div>
  );
}
