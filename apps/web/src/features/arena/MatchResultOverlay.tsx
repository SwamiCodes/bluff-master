import { useEffect, useRef } from 'react';
import { Home, RotateCcw, Trophy, Users } from 'lucide-react';
import type { MatchResultView } from '@free-arena/contracts';
import { GameButton } from '../../components/ui';

export interface MatchResultOverlayProps {
  result: MatchResultView;
  localPlayerId: string;
  mode: 'cpu' | 'online';
  onPlayAgain: () => void;
  onReturnLobby?: () => void;
  onReturnHome: () => void;
}

/**
 * Screen 15 — Match Result Overlay (UI-UX.md §4.15, WIREFRAMES.md §9).
 * Renders confirmed winner ONLY after final claim resolution, or neutral
 * termination ("Match ended — not enough players") with no trophy.
 */
export function MatchResultOverlay({
  result,
  localPlayerId,
  mode,
  onPlayAgain,
  onReturnLobby,
  onReturnHome,
}: MatchResultOverlayProps) {
  const isNeutral = result.outcome === 'insufficient_players';
  const localWon = !isNeutral && result.winnerId === localPlayerId;
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const formatDuration = (sec?: number): string => {
    if (sec === undefined) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s.toString().padStart(2, '0')}s`;
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Match result"
      tabIndex={-1}
      data-testid="match-result-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 focus:outline-none"
    >
      <div className="flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[var(--radius-dialog)] border border-gold/60 bg-surface-raised p-6 text-center shadow-[var(--shadow-dialog)]">
        {!isNeutral ? (
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-gold bg-felt-base text-gold shadow-[var(--shadow-selection)]">
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
        ) : null}

        <div>
          <h2 className="text-2xl font-bold text-text-primary">
            {isNeutral
              ? 'Match ended — not enough players'
              : localWon
                ? 'You win!'
                : `${result.winnerName ?? 'Player'} wins`}
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            {isNeutral
              ? 'Fewer than two participants remained. No gameplay winner recorded.'
              : 'Final claim resolved · Mock match summary'}
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/65 p-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-text-muted">Duration</div>
            <div className="mt-0.5 tabular-nums text-sm font-semibold text-text-primary">
              {formatDuration(result.durationSeconds)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-text-muted">
              Challenges Won
            </div>
            <div className="mt-0.5 tabular-nums text-sm font-semibold text-gold">
              {result.successfulChallenges ?? 0}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2">
          <GameButton
            variant="primary"
            iconLeft={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            onClick={onPlayAgain}
            className="w-full"
          >
            {mode === 'cpu' ? 'Play Again' : 'Rematch'}
          </GameButton>
          <div className="flex gap-2">
            {mode === 'online' && onReturnLobby ? (
              <GameButton
                variant="secondary"
                iconLeft={<Users className="h-4 w-4" aria-hidden="true" />}
                onClick={onReturnLobby}
                className="flex-1"
              >
                Lobby
              </GameButton>
            ) : null}
            <GameButton
              variant="secondary"
              iconLeft={<Home className="h-4 w-4" aria-hidden="true" />}
              onClick={onReturnHome}
              className="flex-1"
            >
              Home
            </GameButton>
          </div>
        </div>
      </div>
    </div>
  );
}
