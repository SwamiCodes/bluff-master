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
  const progressPct = Math.max(0, Math.min(100, Math.round((remainingMs / 30_000) * 100)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Connection lost"
      data-testid="reconnect-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
    >
      <div className="animate-modal-enter relative flex w-full max-w-sm flex-col items-center gap-4 overflow-hidden rounded-[var(--radius-dialog)] border border-warning/65 bg-gradient-to-b from-[#1D2822] to-[#0E1814] p-6 text-center shadow-[0_0_32px_rgba(229,197,139,0.2),0_24px_60px_rgba(0,0,0,0.75)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-warning/80 to-transparent"
        />
        <div className="flex h-13 w-13 items-center justify-center rounded-full border border-warning/70 bg-challenge/35 text-warning shadow-[0_0_20px_rgba(229,197,139,0.24)]">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="w-full">
          <h2 className="text-lg font-bold text-text-primary">Connection Lost</h2>
          <p className="mt-1 font-mono text-sm font-semibold text-warning tabular-nums">
            Reconnecting… {seconds}s remaining
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-arena-bg/85">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D96B5C] to-[#F0D69E] transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-text-secondary">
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
