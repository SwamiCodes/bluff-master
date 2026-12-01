import { useState } from 'react';
import {
  RANKS,
  formatRankQuantity,
  type Rank,
  type TurnDeadline,
  type VisibleCard,
} from '@free-arena/contracts';
import { GameButton, ModalSheet, TurnTimer } from '../../components/ui';
import { APPROVED_TYPOGRAPHY_STUDY, PlayingCard } from '../cards';

export interface ClaimDialogProps {
  open: boolean;
  selectedCards: readonly VisibleCard[];
  turnDeadline: TurnDeadline | null;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: (claimedRank: Rank) => void;
}

/**
 * Compact 13-rank opening claim selector (GAME-RULES.md §5, WIREFRAMES.md §7).
 * - Shown ONLY on an opening turn when no rank is locked.
 * - Quantity derives strictly from selected card IDs (never manually entered).
 * - Actual cards may differ from claimed rank (implicit bluffing).
 * - Preserves selection on Cancel and never pauses or resets the turn timer.
 */
export function ClaimDialog({
  open,
  selectedCards,
  turnDeadline,
  pending = false,
  onCancel,
  onConfirm,
}: ClaimDialogProps) {
  const [chosenRank, setChosenRank] = useState<Rank | null>(null);
  const count = selectedCards.length;

  const handleClose = () => {
    setChosenRank(null);
    onCancel();
  };

  return (
    <ModalSheet
      open={open}
      title="Claim Your Cards"
      description="Choose any rank to open the round. Your actual cards stay hidden."
      onClose={handleClose}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <GameButton variant="secondary" onClick={handleClose} disabled={pending}>
            Cancel
          </GameButton>
          <GameButton
            variant="primary"
            disabled={!chosenRank || count === 0}
            pending={pending}
            onClick={() => {
              if (chosenRank && count > 0) {
                onConfirm(chosenRank);
                setChosenRank(null);
              }
            }}
          >
            {chosenRank ? `Confirm · ${formatRankQuantity(count, chosenRank)}` : 'Choose a rank'}
          </GameButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Selected cards private preview + live non-paused timer */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/70 px-3 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {selectedCards.slice(0, 8).map((card) => (
              <PlayingCard
                key={card.id}
                card={card}
                study={APPROVED_TYPOGRAPHY_STUDY}
                width={36}
                interactive={false}
              />
            ))}
            <span className="ml-1 text-xs font-semibold text-gold tabular-nums">
              {count} {count === 1 ? 'card' : 'cards'} selected
            </span>
          </div>
          {turnDeadline ? (
            <TurnTimer
              remainingMs={turnDeadline.remainingMs}
              durationMs={turnDeadline.durationMs}
              compact
            />
          ) : null}
        </div>

        {/* 13-rank selector grid (7 + 6 on wide/landscape) */}
        <div
          role="radiogroup"
          aria-label="Choose claimed rank"
          className="grid grid-cols-5 gap-1.5 sm:grid-cols-7"
        >
          {RANKS.map((rank) => {
            const isSelected = chosenRank === rank;
            return (
              <button
                key={rank}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setChosenRank(rank);
                }}
                className={[
                  'min-h-[44px] cursor-pointer rounded-[var(--radius-control)] border font-semibold transition-colors',
                  isSelected
                    ? 'border-gold-highlight bg-gold text-on-gold shadow-[var(--shadow-control)]'
                    : 'border-border-control/70 bg-surface text-text-primary hover:border-gold/70 hover:bg-surface-raised',
                ].join(' ')}
              >
                {rank}
              </button>
            );
          })}
        </div>
      </div>
    </ModalSheet>
  );
}
