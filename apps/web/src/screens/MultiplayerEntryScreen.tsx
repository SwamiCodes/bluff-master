import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, KeyRound, PlusCircle } from 'lucide-react';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton } from '../components/ui';
import { audioService } from '../features/presentation';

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
          <div className="flex items-center gap-3">
            <GameButton
              variant="icon"
              aria-label="Back to Home"
              onClick={() => {
                void navigate('/home');
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </GameButton>
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-gold/85 uppercase">
                Private Lounge
              </div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">
                Play with Friends
              </h1>
            </div>
          </div>
          <span className="rounded-full border border-gold/45 bg-[#12201A]/85 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-gold-highlight uppercase">
            2–8 Players
          </span>
        </header>

        <div className="flex flex-col gap-3.5">
          <button
            type="button"
            onClick={() => {
              audioService.play('select', `mp-create-${Date.now()}`);
              void navigate('/create');
            }}
            className="group relative flex min-h-[108px] cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-[var(--radius-dialog)] border-[1.5px] border-[#F2D9A2]/85 bg-[radial-gradient(ellipse_at_top_left,#297D54_0%,#144B33_60%,#0C2F20_100%)] p-5 text-left shadow-[0_0_24px_rgba(232,199,136,0.24),0_14px_30px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,248,224,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFF0C7] hover:shadow-[0_0_32px_rgba(242,217,162,0.38),0_18px_36px_rgba(0,0,0,0.55)] active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#FFF5D4] to-transparent opacity-80"
            />
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold/50 bg-arena-bg/35 text-[#F0D69E]">
                <PlusCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-text-primary">Create Room</span>
                  <span className="rounded-full border border-gold/40 bg-arena-bg/45 px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] text-gold-highlight uppercase">
                    Host
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-text-secondary">
                  Host a private 2–8 player table with code &amp; QR invite
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-gold-highlight transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              audioService.play('select', `mp-join-${Date.now()}`);
              void navigate('/join');
            }}
            className="group relative flex min-h-[108px] cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-[var(--radius-dialog)] border border-gold/35 bg-gradient-to-b from-[#192B23] to-[#0E1915] p-5 text-left shadow-[0_12px_28px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(214,183,123,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/75 hover:from-[#20362C] active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-gold/60 to-transparent opacity-65"
            />
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-arena-bg/50 text-gold">
                <KeyRound className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-text-primary">Join Room</span>
                  <span className="rounded-full border border-border-control/45 bg-arena-bg/55 px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] text-text-secondary uppercase">
                    Code / Link
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-text-secondary">
                  Enter a 6-character invitation code or open an invite link
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-text-secondary transition-transform group-hover:translate-x-0.5 group-hover:text-gold" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-[var(--radius-control)] border border-gold/20 bg-[#12201A]/75 px-4 py-3 text-xs leading-relaxed text-text-secondary backdrop-blur-sm">
          No account required. Share your 6-character room code or QR code with friends to join the
          same private table.
        </div>
      </div>
    </PortraitShell>
  );
}
