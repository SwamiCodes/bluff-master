import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, KeyRound, PlusCircle } from 'lucide-react';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton } from '../components/ui';

/**
 * Screen 04 — Multiplayer Entry (UI-UX.md §4.04, WIREFRAMES.md §3.04).
 * Connects to the authoritative Socket.IO private-room backend.
 */
export function MultiplayerEntryScreen() {
  const navigate = useNavigate();

  return (
    <PortraitShell maxWidthClass="max-w-lg">
      <div data-testid="multiplayer-entry-screen" className="flex flex-col gap-5">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GameButton
              variant="icon"
              aria-label="Back to Home"
              onClick={() => {
                void navigate('/home');
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </GameButton>
            <h1 className="text-xl font-semibold text-text-primary">Play with Friends</h1>
          </div>
          <span className="rounded-full border border-gold/50 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-gold">
            Private Rooms
          </span>
        </header>

        <div className="flex flex-col gap-3.5">
          <button
            type="button"
            onClick={() => {
              void navigate('/create');
            }}
            className="group flex min-h-[96px] cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-dialog)] border border-gold/70 bg-[radial-gradient(ellipse_at_top_left,var(--felt-light)_0%,var(--felt-base)_78%)] p-5 text-left shadow-[var(--shadow-dialog)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-on-gold">
                <PlusCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-lg font-semibold text-text-primary">Create Room</div>
                <div className="text-xs text-text-secondary">
                  Host a private 2–8 player table with code &amp; QR invite
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              void navigate('/join');
            }}
            className="group flex min-h-[96px] cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-dialog)] border border-border-control/80 bg-surface p-5 text-left shadow-[var(--shadow-control)] transition-all hover:-translate-y-0.5 hover:border-gold/60 hover:bg-surface-raised active:scale-[0.98]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-control bg-surface-raised text-gold">
                <KeyRound className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-lg font-semibold text-text-primary">Join Room</div>
                <div className="text-xs text-text-secondary">
                  Enter a 6-character invitation code or open an invite link
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-text-secondary group-hover:text-gold" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface/60 px-3.5 py-2.5 text-xs text-text-secondary">
          No account required. Share your 6-character room code or QR code with friends on the same
          table.
        </div>
      </div>
    </PortraitShell>
  );
}
