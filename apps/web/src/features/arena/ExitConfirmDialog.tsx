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
      <p className="text-sm text-text-secondary">
        You can cancel to stay right at the table. Opening settings or history never leaves the
        match.
      </p>
    </ModalSheet>
  );
}
