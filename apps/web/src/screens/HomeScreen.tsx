import { useCallback, useRef, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Link2,
  Lock,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { SUIT_PATHS } from '../features/cards';
import {
  CreatorCardOverlay,
  type CreatorOverlayPhase,
} from '../features/creator/CreatorCardOverlay';
import {
  HomeRoyalFan,
  type HomeRoyalFanHandle,
  type SecretCardSourceGeometry,
} from '../features/creator/HomeRoyalFan';
import { audioService } from '../features/presentation';
import { SettingsDialog } from '../features/settings/SettingsDialog';
import { HowToPlayDialog } from '../features/tutorial/HowToPlayDialog';
import { usePwaStatus } from '../platform/pwaController';
import { useReducedMotionPreference } from '../platform/useReducedMotion';
import { useSettingsStore } from '../stores/settingsStore';

/**
 * Screen 02 — Home (Version A+: AAA Cinematic Emerald Luxury).
 * - Preserves approved 52-card SVG artwork, universal card back, and semantic tokens.
 * - Synchronized 5-card Royal Fan breathing + Secret 5th-Card Collector's Edition Easter Egg (easteregg.md).
 * - Micro-woven emerald felt atmosphere, sculpted metallic gold typography, specular-rim
 *   mode cards, working Quick-Join bar, and zero-overflow responsive layout.
 */
export function HomeScreen() {
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<CreatorOverlayPhase>('idle');
  const [secretSource, setSecretSource] = useState<SecretCardSourceGeometry | null>(null);
  const fanHandleRef = useRef<HomeRoyalFanHandle | null>(null);
  const queuedCloseRef = useRef(false);
  const returnFocusToEmblemRef = useRef(false);
  const emblemRef = useRef<HTMLButtonElement | null>(null);
  const [quickCode, setQuickCode] = useState('');
  const pwa = usePwaStatus();
  const reducedMotion = useReducedMotionPreference();
  const soundEffects = useSettingsStore((s) => s.soundEffects);
  const setSoundEffects = useSettingsStore((s) => s.setSoundEffects);

  const handleRevealSecret = useCallback(
    (source: SecretCardSourceGeometry, fromEmblem = false) => {
      if (overlayPhase !== 'idle') return;
      queuedCloseRef.current = false;
      returnFocusToEmblemRef.current = fromEmblem;
      setSecretSource(source);
      setOverlayPhase('opening');
      audioService.play('flip', `creator-open-${Date.now()}`);
    },
    [overlayPhase],
  );

  const handleOpenCreatorFromEmblem = () => {
    if (overlayPhase !== 'idle') return;
    const measured = fanHandleRef.current?.measureSecretCard();
    if (measured) {
      handleRevealSecret(measured, true);
    } else {
      handleRevealSecret(
        {
          cx: window.innerWidth / 2,
          cy: window.innerHeight / 2,
          width: 110,
          height: 154,
          rotDeg: 26,
        },
        true,
      );
    }
  };

  const handleOpenComplete = useCallback(() => {
    if (queuedCloseRef.current) {
      queuedCloseRef.current = false;
      setOverlayPhase('closing');
      return;
    }
    setOverlayPhase((curr) => (curr === 'opening' ? 'open' : curr));
  }, []);

  const handleRequestClose = useCallback(() => {
    setOverlayPhase((curr) => {
      if (curr === 'open') return 'closing';
      if (curr === 'opening') {
        queuedCloseRef.current = true;
      }
      return curr;
    });
  }, []);

  const handleCloseComplete = useCallback(() => {
    queuedCloseRef.current = false;
    setOverlayPhase('idle');
    setSecretSource(null);
    requestAnimationFrame(() => {
      if (returnFocusToEmblemRef.current) {
        emblemRef.current?.focus({ preventScroll: true });
      } else {
        fanHandleRef.current?.focusTrigger();
      }
    });
  }, []);

  const handleRemeasureSource = useCallback(
    () => fanHandleRef.current?.measureSecretCard() ?? null,
    [],
  );

  const handleQuickJoin = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = quickCode
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    if (cleaned.length > 0) {
      void navigate(`/join?code=${encodeURIComponent(cleaned)}`);
    } else {
      void navigate('/join');
    }
  };

  return (
    <div
      data-testid="home-screen"
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden bg-arena-bg text-text-primary"
      style={{
        paddingTop: 'max(14px, var(--safe-top))',
        paddingBottom: 'max(14px, var(--safe-bottom))',
        paddingLeft: 'max(16px, var(--safe-left))',
        paddingRight: 'max(16px, var(--safe-right))',
      }}
    >
      {/* Layered Cinematic Emerald Spotlight + Felt Micro-Weave + Corner Suit Watermarks */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 64% 58% at 58% 12%, rgba(38, 122, 82, 0.54) 0%, rgba(22, 75, 53, 0.24) 44%, rgba(11, 20, 18, 0) 78%), radial-gradient(ellipse 46% 38% at 20% 80%, rgba(214, 183, 123, 0.09) 0%, rgba(11, 20, 18, 0) 70%), radial-gradient(ellipse 40% 34% at 78% 55%, rgba(229, 197, 139, 0.07) 0%, rgba(11, 20, 18, 0) 72%)',
        }}
      >
        {/* Subtle micro-felt diagonal texture */}
        <svg className="absolute inset-0 h-full w-full opacity-[0.045]">
          <defs>
            <pattern id="home-felt-weave" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M0 12L12 0M-3 3L3 -3M9 15L15 9" stroke="#E5C58B" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#home-felt-weave)" />
        </svg>

        {/* Faint luxury corner suit watermarks */}
        <svg
          viewBox="0 0 24 24"
          className="absolute -left-5 top-20 h-36 w-36 text-gold opacity-[0.04]"
        >
          <path d={SUIT_PATHS.spades} fill="currentColor" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className="absolute -right-5 top-20 h-36 w-36 text-gold opacity-[0.04]"
        >
          <path d={SUIT_PATHS.hearts} fill="currentColor" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className="absolute bottom-6 left-4 h-28 w-28 text-gold opacity-[0.035]"
        >
          <path d={SUIT_PATHS.diamonds} fill="currentColor" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className="absolute bottom-6 right-4 h-28 w-28 text-gold opacity-[0.035]"
        >
          <path d={SUIT_PATHS.clubs} fill="currentColor" />
        </svg>
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-0.5 py-1 sm:gap-3 sm:px-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            ref={emblemRef}
            type="button"
            data-testid="home-spade-emblem"
            aria-label="Creator profile — Jatin (@SwamiCodes)"
            title="Meet the Creator — Jatin (@SwamiCodes)"
            onClick={handleOpenCreatorFromEmblem}
            className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gold/65 bg-gradient-to-b from-[#2A3B31] to-[#101A16] shadow-[0_4px_16px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,244,210,0.22)] transition-all duration-150 hover:border-gold-highlight hover:shadow-[0_0_16px_rgba(229,197,139,0.45)] active:scale-90 sm:h-10 sm:w-10"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d={SUIT_PATHS.spades} fill="#EBD099" />
            </svg>
          </button>
          <div className="flex min-w-0 flex-col">
            <span className="truncate whitespace-nowrap text-[11px] font-extrabold tracking-[0.12em] text-text-primary uppercase sm:text-base sm:tracking-[0.24em]">
              Free Arena
            </span>
            <span className="hidden text-[9px] font-semibold tracking-[0.24em] text-gold/80 uppercase sm:block">
              Private Bluff Lounge
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            aria-label="How to Play"
            onClick={() => {
              setTutorialOpen(true);
            }}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-gold/35 bg-[#12201A]/80 text-xs font-semibold text-text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-all hover:border-gold/75 hover:bg-surface-raised min-[440px]:h-auto min-[440px]:min-h-[36px] min-[440px]:w-auto min-[440px]:rounded-full min-[440px]:px-3 min-[440px]:py-1.5 sm:min-h-[42px] sm:px-5 sm:text-sm"
          >
            <BookOpen className="h-4 w-4 text-gold sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden min-[440px]:inline">How to Play</span>
          </button>

          <button
            type="button"
            aria-label={soundEffects ? 'Mute sound effects' : 'Enable sound effects'}
            aria-pressed={soundEffects}
            onClick={() => {
              const next = !soundEffects;
              setSoundEffects(next);
              if (next) {
                audioService.play('select', `sound-on-${Date.now()}`);
              }
            }}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gold/35 bg-[#12201A]/80 text-gold shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-all hover:border-gold/75 hover:bg-surface-raised sm:h-[42px] sm:w-[42px]"
          >
            {soundEffects ? (
              <Volume2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
            ) : (
              <VolumeX
                className="h-4 w-4 text-text-muted sm:h-[18px] sm:w-[18px]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            aria-label="Open settings"
            onClick={() => {
              setSettingsOpen(true);
            }}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gold/35 bg-[#12201A]/80 text-gold shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-all hover:border-gold/75 hover:bg-surface-raised sm:h-[42px] sm:w-[42px]"
          >
            <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="home-hero-grid relative z-10 mx-auto my-auto grid w-full max-w-6xl items-center gap-6 px-0.5 py-3 sm:px-3 lg:grid-cols-12 lg:gap-8 lg:py-4">
        {/* Left Column: Gold Badge + Sculpted Metallic BLUFF + Luxury Mode Cards + Quick Join */}
        <div className="home-hero-left order-2 flex w-full min-w-0 flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          {/* Solid Brushed Gold Pill Badge with specular top edge */}
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-[#FFF3D1]/60 bg-gradient-to-r from-[#F0D69E] via-[#D9B675] to-[#C29A56] px-2.5 py-1 text-[9.5px] font-extrabold tracking-[0.08em] text-[#141F17] uppercase shadow-[0_6px_20px_rgba(214,183,123,0.32),inset_0_1px_0_rgba(255,255,255,0.5)] sm:gap-1.5 sm:px-4 sm:py-1.5 sm:text-[11px] sm:tracking-[0.13em]">
            <span>Classic Card Game</span>
            <span className="opacity-55">·</span>
            <span>2–8 Players</span>
            <span className="opacity-55">·</span>
            <span>No Login</span>
          </div>

          {/* Sculpted Metallic Champagne-Gold Display Title with warm glow */}
          <div className="relative mt-3">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-6 -inset-y-2 rounded-full bg-gold/12 blur-2xl"
            />
            <h1
              className="home-hero-title relative bg-[linear-gradient(180deg,#FFF9E8_0%,#EBC98B_56%,#B0843F_100%)] bg-clip-text text-[clamp(2.55rem,11.5vw,3.75rem)] leading-[1.02] font-black tracking-[0.05em] text-transparent uppercase sm:text-[clamp(3.25rem,7.5vw,4.35rem)] lg:text-[clamp(3.6rem,5.1vw,4.65rem)]"
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 8px 22px rgba(0, 0, 0, 0.75))',
              }}
            >
              Bluff
              <br className="home-hero-break" /> Master
            </h1>
          </div>

          {/* Subtle ornamental 4-suit divider line */}
          <div
            aria-hidden="true"
            className="home-hero-divider mt-2.5 flex items-center gap-2.5 text-xs text-gold/75"
          >
            <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-gold/60 lg:hidden" />
            <span className="tracking-[0.35em]">♠ ♥ ♣ ♦</span>
            <span className="h-[1px] w-16 bg-gradient-to-r from-gold/60 to-transparent" />
          </div>

          <p className="home-hero-subtitle mt-2.5 max-w-md text-sm leading-relaxed text-text-secondary sm:text-base">
            Outsmart friends in private rooms or sharpen your instincts against smart CPU
            opponents.
          </p>

          {/* Luxury Centered Game Mode Cards with Specular Top Rim & Subtle Hover Glow */}
          <div className="home-mode-grid mt-6 grid w-full max-w-[532px] grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Primary Card: Play with Friends */}
            <button
              type="button"
              onClick={() => {
                audioService.play('select', `home-mp-${Date.now()}`);
                void navigate('/multiplayer');
              }}
              className="home-mode-card group relative flex min-h-[178px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[var(--radius-dialog)] border-[1.5px] border-[#F2D9A2] bg-[radial-gradient(ellipse_at_top,#297D54_0%,#144B33_58%,#0C2F20_100%)] px-5 py-6 text-center shadow-[0_0_26px_rgba(232,199,136,0.34),0_16px_34px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,248,224,0.38)] transition-all duration-200 hover:-translate-y-1 hover:border-[#FFF0C7] hover:shadow-[0_0_38px_rgba(242,217,162,0.5),0_20px_42px_rgba(0,0,0,0.6)] active:scale-[0.98]"
            >
              {/* Top specular gold glint */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFF6D6] to-transparent opacity-85"
              />
              {/* Subtle corner mode badge */}
              <span className="absolute top-3 right-3 rounded-full border border-gold/45 bg-arena-bg/45 px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] text-gold-highlight uppercase">
                Live · 2–8P
              </span>

              <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-gold/45 bg-arena-bg/30 shadow-[inset_0_1px_0_rgba(255,244,210,0.2)] transition-transform duration-200 group-hover:scale-105">
                <Users
                  className="h-7 w-7 text-[#F0D69E] drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3 text-lg font-bold tracking-tight text-text-primary">
                Play with Friends
              </div>
              <div className="mt-1 text-xs leading-snug text-text-secondary">
                Private rooms · 2–8 players
                <br />
                QR &amp; code invite
              </div>
            </button>

            {/* Secondary Card: Play vs CPU */}
            <button
              type="button"
              onClick={() => {
                audioService.play('select', `home-cpu-${Date.now()}`);
                void navigate('/cpu');
              }}
              className="home-mode-card group relative flex min-h-[178px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[var(--radius-dialog)] border border-gold/40 bg-gradient-to-b from-[#192B23] via-[#12211B] to-[#0D1814] px-5 py-6 text-center shadow-[0_14px_30px_rgba(0,0,0,0.46),inset_0_1px_0_rgba(214,183,123,0.18)] transition-all duration-200 hover:-translate-y-1 hover:border-gold-highlight/80 hover:from-[#1F352B] hover:shadow-[0_0_24px_rgba(214,183,123,0.2),0_18px_36px_rgba(0,0,0,0.55)] active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-gold/65 to-transparent opacity-65"
              />
              <span className="absolute top-3 right-3 rounded-full border border-border-control/45 bg-arena-bg/55 px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] text-text-secondary uppercase">
                Offline AI
              </span>

              <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-gold/30 bg-arena-bg/45 transition-transform duration-200 group-hover:scale-105 group-hover:border-gold/60">
                <Cpu
                  className="h-7 w-7 text-[#D6B77B] drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3 text-lg font-bold tracking-tight text-text-primary">
                Play vs CPU
              </div>
              <div className="mt-1 text-xs leading-snug text-text-secondary">
                Offline ready · Easy,
                <br />
                Medium &amp; Hard
              </div>
            </button>
          </div>

          {/* Sleek Quick-Join Room Code Bar */}
          <form
            onSubmit={handleQuickJoin}
            className="home-quick-join mt-4 flex w-full max-w-[532px] items-center gap-2 rounded-[var(--radius-panel)] border border-gold/30 bg-[#121E1A]/90 p-2 pl-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-md transition-colors focus-within:border-gold/70"
          >
            <Link2 className="hidden h-4 w-4 shrink-0 text-gold sm:block" aria-hidden="true" />
            <label
              htmlFor="home-quick-join-code"
              className="hidden shrink-0 text-xs font-medium whitespace-nowrap text-text-secondary sm:block sm:text-sm"
            >
              Have a room code?
            </label>
            <input
              id="home-quick-join-code"
              type="text"
              value={quickCode}
              onChange={(e) => {
                setQuickCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 6),
                );
              }}
              placeholder="A7K29X"
              maxLength={6}
              autoComplete="off"
              spellCheck={false}
              aria-label="Room code"
              className="min-w-0 flex-1 rounded-lg border border-border-subtle/65 bg-[#09100E] px-3 py-2 text-center font-mono text-sm font-bold tracking-[0.22em] text-text-primary uppercase placeholder:text-text-muted/65 focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FFF1CC]/50 bg-gradient-to-b from-[#F0D69E] to-[#C29752] px-4 py-2 text-xs font-extrabold whitespace-nowrap text-[#152018] shadow-[0_4px_16px_rgba(214,183,123,0.34),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all hover:brightness-105 active:scale-[0.98] sm:px-5 sm:text-sm"
            >
              <span>Join Table</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Right Column: Grand 3D Mahogany-Emerald Oval Medallion + 5-Card Royal Fan (easteregg.md) */}
        <HomeRoyalFan
          fanHandleRef={fanHandleRef}
          reducedMotion={reducedMotion}
          overlayActive={overlayPhase !== 'idle'}
          onRevealSecret={(src) => {
            handleRevealSecret(src, false);
          }}
        />
      </main>

      {/* Clean Minimal Bottom Trust Strip with Subtle Gold Icons */}
      <footer className="home-footer-strip relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-2 pt-2 pb-1 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-text-muted sm:gap-x-5 sm:text-xs">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-gold/80" aria-hidden="true" />
            100% Free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-gold/80" aria-hidden="true" />
            No Login Required
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-gold/80" aria-hidden="true" />
            Private Rooms
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-gold/80" aria-hidden="true" />
            Fair Bluff Engine
          </span>
          <span
            data-testid={pwa.offlineReady ? 'pwa-offline-ready' : undefined}
            className="inline-flex items-center gap-1.5"
          >
            <WifiOff className="h-3.5 w-3.5 text-gold/80" aria-hidden="true" />
            Offline Ready
          </span>
        </div>

        {pwa.updateAvailable ? (
          <button
            type="button"
            onClick={() => {
              pwa.applyUpdate();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/60 bg-surface px-3 py-1 text-[11px] font-semibold text-gold hover:bg-surface-raised"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Update available — reload between matches
          </button>
        ) : null}
      </footer>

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
      <CreatorCardOverlay
        phase={overlayPhase}
        sourceGeometry={secretSource}
        reducedMotion={reducedMotion}
        onRemeasureSource={handleRemeasureSource}
        onOpenComplete={handleOpenComplete}
        onRequestClose={handleRequestClose}
        onCloseComplete={handleCloseComplete}
      />
    </div>
  );
}
