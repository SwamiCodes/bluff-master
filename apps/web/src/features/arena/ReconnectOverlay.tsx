import { RefreshCw, WifiOff } from 'lucide-react';
import { GameButton } from '../../components/ui';

export interface ReconnectOverlayProps {
  remainingMs: number;
  onRetry: () => void;
  onLeave: () => void;
}

/**
 * Screen 18 — Reconnection / Network Recovery Overlay (UI-UX.md §4.18, WIREFRAMES.md §9).
 * Shows 30-second reconnect grace window, Retry & Leave actions; disables stale commands.
 */
export function ReconnectOverlay({ remainingMs, onRetry, onLeave }: ReconnectOverlayProps) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Connection lost"
      data-testid="reconnect-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-[var(--radius-dialog)] border border-warning/60 bg-surface-raised p-6 text-center shadow-[var(--shadow-dialog)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-warning/60 bg-challenge/30 text-warning">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-text-primary">Connection Lost</h2>
          <p className="mt-1 tabular-nums text-sm text-warning">
            Reconnecting… {seconds}s remaining
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Actions are disabled until your session is restored. Match timers continue on the
            server.
          </p>
        </div>

        <div className="flex w-full gap-2">
          <GameButton
            variant="primary"
            iconLeft={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            onClick={onRetry}
            className="flex-1"
          >
            Retry Now
          </GameButton>
          <GameButton variant="challenge" onClick={onLeave} className="flex-1">
            Leave
          </GameButton>
        </div>
      </div>
    </div>
  );
}
