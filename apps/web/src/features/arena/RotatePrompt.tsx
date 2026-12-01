import { Maximize2, RotateCw } from 'lucide-react';
import { GameButton } from '../../components/ui';

export interface RotatePromptProps {
  fullscreenSupported: boolean;
  statusNote?: string | null;
  onRequestFullscreen: () => void;
  onContinueInBrowser: () => void;
  onExit?: () => void;
}

/**
 * Manual rotate-device fallback for portrait mobile screens (RESPONSIVE.md §2).
 * Never rotates the DOM with CSS; never traps desktop or unsupported browsers.
 */
export function RotatePrompt({
  fullscreenSupported,
  statusNote,
  onRequestFullscreen,
  onContinueInBrowser,
  onExit,
}: RotatePromptProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate your device to landscape"
      data-testid="rotate-prompt"
      className="fixed inset-0 z-40 flex items-center justify-center bg-arena-bg/95 p-4"
    >
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-[var(--radius-dialog)] border border-border-control/70 bg-surface-raised p-6 text-center shadow-[var(--shadow-dialog)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/60 bg-felt-base text-gold">
          <RotateCw className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-text-primary">Rotate to Landscape</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Bluff is designed for horizontal table play so all seats and cards stay clear.
          </p>
          {statusNote ? (
            <p className="mt-2 text-xs font-medium text-warning">{statusNote}</p>
          ) : null}
        </div>

        <div className="flex w-full flex-col gap-2">
          {fullscreenSupported ? (
            <GameButton
              variant="primary"
              iconLeft={<Maximize2 className="h-4 w-4" aria-hidden="true" />}
              onClick={onRequestFullscreen}
              className="w-full"
            >
              Enter Fullscreen Landscape
            </GameButton>
          ) : null}
          <GameButton variant="secondary" onClick={onContinueInBrowser} className="w-full">
            Continue in Browser
          </GameButton>
          {onExit ? (
            <GameButton variant="ghost" onClick={onExit} className="w-full">
              Exit Arena
            </GameButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}
