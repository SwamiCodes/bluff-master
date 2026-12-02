import { LogOut } from 'lucide-react';
import { GameButton, ModalSheet } from '../../components/ui';

export interface ExitConfirmDialogProps {
  open: boolean;
  mode: 'cpu' | 'online';
  onKeepPlaying: () => void;
  onConfirmLeave: () => void;
}

/**
 * Screen 19 — Exit Confirmation Modal (UI-UX.md §4.19, WIREFRAMES.md §9).
 * Preserves active session until explicit confirmation.
 */
export function ExitConfirmDialog({
  open,
  mode,
  onKeepPlaying,
  onConfirmLeave,
}: ExitConfirmDialogProps) {
  return (
    <ModalSheet
      open={open}
      title="Leave game?"
      description={
        mode === 'online'
          ? 'Leaving removes your seat from this room and retires your remaining hand face-down.'
          : 'Your current practice match progress will be cleared.'
      }
      onClose={onKeepPlaying}
      footer={
        <>
          <GameButton variant="secondary" onClick={onKeepPlaying}>
            Keep Playing
          </GameButton>
          <GameButton variant="challenge" onClick={onConfirmLeave}>
            Leave Game
          </GameButton>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-[var(--radius-control)] border border-gold/20 bg-[#0B1512]/80 p-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-danger-text/35 bg-challenge/25 text-danger-text">
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="text-sm leading-relaxed text-text-secondary">
          You can cancel to stay right at the table. Opening settings or history never leaves the
          match.
        </p>
      </div>
    </ModalSheet>
  );
}
