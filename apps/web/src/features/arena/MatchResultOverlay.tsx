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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md focus:outline-none"
    >
      <div className="animate-modal-enter relative flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[var(--radius-dialog)] border border-gold-highlight/70 bg-gradient-to-b from-[#193026] to-[#0E1B16] p-6 text-center shadow-[0_0_40px_rgba(214,183,123,0.22),0_24px_60px_rgba(0,0,0,0.75)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#FFF5D4] to-transparent opacity-85"
        />
        {!isNeutral ? (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold-highlight bg-gradient-to-b from-[#297450] to-[#13402B] text-[#FFF1C7] shadow-[0_0_26px_rgba(229,197,139,0.42)]">
            <Trophy className="h-8 w-8" aria-hidden="true" />
          </div>
        ) : null}

        <div>
          {!isNeutral ? (
            <div className="text-[10px] font-extrabold tracking-[0.26em] text-gold-highlight uppercase">
              {localWon ? 'Victory' : 'Match Complete'}
            </div>
          ) : null}
          <h2
            className={`mt-1 font-black tracking-wide ${
              isNeutral
                ? 'text-xl text-text-primary'
                : 'bg-gradient-to-b from-[#FFF9E6] via-[#E9C98E] to-[#B0833E] bg-clip-text text-3xl text-transparent uppercase'
            }`}
            style={isNeutral ? undefined : { fontFamily: 'var(--font-display)' }}
          >
            {isNeutral
              ? 'Match ended — not enough players'
              : localWon
                ? 'You win!'
                : `${result.winnerName ?? 'Player'} wins`}
          </h2>
          <p className="mt-1.5 text-xs text-text-secondary">
            {isNeutral
              ? 'Fewer than two participants remained. No gameplay winner recorded.'
              : 'Final claim resolved · Official match summary'}
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5 rounded-[var(--radius-control)] border border-gold/25 bg-[#0A1310]/85 p-3 text-center shadow-inner">
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-text-muted uppercase">
              Duration
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-text-primary tabular-nums">
              {formatDuration(result.durationSeconds)}
            </div>
          </div>
          <div className="border-l border-gold/15">
            <div className="text-[10px] font-semibold tracking-wider text-text-muted uppercase">
              Challenges Won
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-gold-highlight tabular-nums">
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
