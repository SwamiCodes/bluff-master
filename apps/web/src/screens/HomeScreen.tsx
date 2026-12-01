import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Cpu, RefreshCw, Settings, Users, WifiOff } from 'lucide-react';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton, StatusPill } from '../components/ui';
import { APPROVED_TYPOGRAPHY_STUDY, PlayingCard, SUIT_PATHS } from '../features/cards';
import { SettingsDialog } from '../features/settings/SettingsDialog';
import { HowToPlayDialog } from '../features/tutorial/HowToPlayDialog';
import { usePwaStatus } from '../platform/pwaController';

const HERO_CARDS = [
  { id: 'hero-as', rank: 'A' as const, suit: 'spades' as const, rot: -14, x: -24, y: 6 },
  { id: 'hero-qh', rank: 'Q' as const, suit: 'hearts' as const, rot: 0, x: 0, y: 0 },
  { id: 'hero-kc', rank: 'K' as const, suit: 'clubs' as const, rot: 14, x: 24, y: 6 },
];

/**
 * Screen 02 — Home (UI-UX.md §4.02, WIREFRAMES.md §3.02).
 * Portrait-friendly on phones, side-by-side mode cards on wide screens.
 * No login, ads, public matchmaking, or traditional website navbar.
 */
export function HomeScreen() {
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const pwa = usePwaStatus();

  return (
    <PortraitShell maxWidthClass="max-w-2xl">
      <div data-testid="home-screen" className="flex min-h-[calc(100dvh-48px)] flex-col justify-between">
        {/* Compact brand header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/60 bg-felt-base">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d={SUIT_PATHS.spades} fill="#D6B77B" />
              </svg>
            </div>
            <div>
              <span className="text-sm font-bold tracking-[0.14em] text-text-primary uppercase">
                Free Arena
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusPill tone="mock">Interactive Prototype</StatusPill>
            <GameButton
              variant="icon"
              aria-label="Open settings"
              onClick={() => {
                setSettingsOpen(true);
              }}
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </GameButton>
          </div>
        </header>

        {/* Center Bluff identity + fanned approved card artwork */}
        <main className="my-6 flex flex-col items-center text-center">
          <div className="relative mb-5 flex h-[112px] w-[170px] items-center justify-center">
            {HERO_CARDS.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  position: 'absolute',
                  transform: `translate(${item.x}px, ${item.y}px) rotate(${item.rot}deg)`,
                  zIndex: idx + 1,
                }}
              >
                <PlayingCard
                  card={{ id: item.id, rank: item.rank, suit: item.suit }}
                  study={APPROVED_TYPOGRAPHY_STUDY}
                  width={68}
                  interactive={false}
                />
              </div>
            ))}
          </div>

          <h1 className="text-4xl font-bold tracking-[0.12em] text-text-primary uppercase sm:text-5xl">
            Bluff
          </h1>
          <p className="mt-2 max-w-sm text-sm text-text-secondary">
            Play classic Bluff with friends in a private room or practice against CPU opponents. No
            login required.
          </p>

          {/* Two primary mode cards (stacked on narrow portrait, side-by-side on wide) */}
          <div className="mt-7 grid w-full gap-3.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                void navigate('/multiplayer');
              }}
              className="group flex min-h-[108px] cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-dialog)] border border-gold/70 bg-[radial-gradient(ellipse_at_top_left,var(--felt-light)_0%,var(--felt-base)_78%)] p-5 text-left shadow-[var(--shadow-dialog)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-on-gold">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-text-primary">Play with Friends</div>
                  <div className="mt-0.5 text-xs text-text-secondary">
                    Private room · 2–8 players · Code or QR invite
                  </div>
                </div>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                void navigate('/cpu');
              }}
              className="group flex min-h-[108px] cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-dialog)] border border-border-control/80 bg-surface p-5 text-left shadow-[var(--shadow-control)] transition-all duration-150 hover:-translate-y-0.5 hover:border-gold/60 hover:bg-surface-raised active:scale-[0.98]"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-control bg-surface-raised text-gold">
                  <Cpu className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-text-primary">Play vs CPU</div>
                  <div className="mt-0.5 text-xs text-text-secondary">
                    Offline practice · 2–4 players · Easy / Medium / Hard
                  </div>
                </div>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-text-secondary transition-transform group-hover:translate-x-0.5 group-hover:text-gold"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Secondary How to Play action */}
          <div className="mt-5">
            <GameButton
              variant="ghost"
              iconLeft={<BookOpen className="h-4 w-4 text-gold" aria-hidden="true" />}
              onClick={() => {
                setTutorialOpen(true);
              }}
            >
              How to Play
            </GameButton>
          </div>
        </main>

        {/* Discreet footer note & honest offline PWA readiness (never disrupts active matches) */}
        <footer className="flex flex-col items-center gap-1.5 pb-2 text-center text-xs text-text-muted">
          <div>Free entertainment · No account needed</div>
          {pwa.offlineReady ? (
            <span
              data-testid="pwa-offline-ready"
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface/80 px-2.5 py-0.5 text-[11px] text-success"
            >
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Offline CPU ready
            </span>
          ) : null}
          {pwa.updateAvailable ? (
            <button
              type="button"
              onClick={pwa.applyUpdate}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-gold/60 bg-surface-raised px-3 py-1 text-[11px] font-medium text-gold hover:bg-felt-base"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Update available — Reload
            </button>
          ) : null}
        </footer>
      </div>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />
      <HowToPlayDialog
        open={tutorialOpen}
        onClose={() => {
          setTutorialOpen(false);
        }}
      />
    </PortraitShell>
  );
}
