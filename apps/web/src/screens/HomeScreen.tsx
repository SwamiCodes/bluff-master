import { useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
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
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard, SUIT_PATHS } from '../features/cards';
import { audioService } from '../features/presentation';
import { SettingsDialog } from '../features/settings/SettingsDialog';
import { HowToPlayDialog } from '../features/tutorial/HowToPlayDialog';
import { usePwaStatus } from '../platform/pwaController';
import { useReducedMotionPreference } from '../platform/useReducedMotion';
import { useSettingsStore } from '../stores/settingsStore';

interface HeroCardSpec {
  id: string;
  kind: 'face' | 'back';
  rank?: 'A' | 'Q' | 'K' | 'J';
  suit?: 'spades' | 'hearts' | 'clubs' | 'diamonds';
  desktop: { x: number; y: number; rot: number; z: number };
  mobile: { x: number; y: number; rot: number; z: number };
}

const ROYAL_FAN: readonly HeroCardSpec[] = [
  {
    id: 'hero-as',
    kind: 'face',
    rank: 'A',
    suit: 'spades',
    desktop: { x: -138, y: 24, rot: -26, z: 1 },
    mobile: { x: -74, y: 14, rot: -24, z: 1 },
  },
  {
    id: 'hero-qh',
    kind: 'face',
    rank: 'Q',
    suit: 'hearts',
    desktop: { x: -69, y: -4, rot: -12, z: 2 },
    mobile: { x: -37, y: -2, rot: -11, z: 2 },
  },
  {
    id: 'hero-kc',
    kind: 'face',
    rank: 'K',
    suit: 'clubs',
    desktop: { x: 0, y: -16, rot: 0, z: 3 },
    mobile: { x: 0, y: -9, rot: 0, z: 3 },
  },
  {
    id: 'hero-jd',
    kind: 'face',
    rank: 'J',
    suit: 'diamonds',
    desktop: { x: 69, y: -4, rot: 13, z: 4 },
    mobile: { x: 37, y: -2, rot: 12, z: 4 },
  },
  {
    id: 'hero-back',
    kind: 'back',
    desktop: { x: 134, y: 26, rot: 28, z: 5 },
    mobile: { x: 72, y: 15, rot: 26, z: 5 },
  },
];

/**
 * Screen 02 — Home (Version A+: AAA Cinematic Emerald Luxury).
 * - Preserves approved 52-card SVG artwork, universal card back, and semantic tokens.
 * - Animated royal 5-card fan reveal + subtle card hover lift (respects reduced motion).
 * - Micro-woven emerald felt atmosphere, sculpted metallic gold typography, specular-rim
 *   mode cards, working Quick-Join bar, and zero-overflow responsive layout.
 */
export function HomeScreen() {
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [quickCode, setQuickCode] = useState('');
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const pwa = usePwaStatus();
  const reducedMotion = useReducedMotionPreference();
  const soundEffects = useSettingsStore((s) => s.soundEffects);
  const setSoundEffects = useSettingsStore((s) => s.setSoundEffects);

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
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/65 bg-gradient-to-b from-[#2A3B31] to-[#101A16] shadow-[0_4px_16px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,244,210,0.22)] sm:h-10 sm:w-10">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d={SUIT_PATHS.spades} fill="#EBD099" />
            </svg>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate whitespace-nowrap text-xs font-extrabold tracking-[0.2em] text-text-primary uppercase sm:text-base sm:tracking-[0.24em]">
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
            onClick={() => {
              setTutorialOpen(true);
            }}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/35 bg-[#12201A]/80 px-3 py-1.5 text-xs font-semibold text-text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-all hover:border-gold/75 hover:bg-surface-raised sm:min-h-[42px] sm:px-5 sm:text-sm"
          >
            <BookOpen className="h-3.5 w-3.5 text-gold sm:h-4 sm:w-4" aria-hidden="true" />
            <span>How to Play</span>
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
        <div className="home-hero-left order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          {/* Solid Brushed Gold Pill Badge with specular top edge */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF3D1]/60 bg-gradient-to-r from-[#F0D69E] via-[#D9B675] to-[#C29A56] px-3.5 py-1 text-[10px] font-extrabold tracking-[0.13em] text-[#141F17] uppercase shadow-[0_6px_20px_rgba(214,183,123,0.32),inset_0_1px_0_rgba(255,255,255,0.5)] sm:px-4 sm:py-1.5 sm:text-[11px]">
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
              className="home-hero-title relative bg-gradient-to-b from-[#FFF9E6] via-[#E9C98E] to-[#9F7536] bg-clip-text text-6xl leading-[0.94] font-black tracking-[0.1em] text-transparent uppercase sm:text-7xl lg:text-[90px]"
              style={{
                fontFamily: 'var(--font-display)',
                filter: 'drop-shadow(0 8px 20px rgba(0, 0, 0, 0.78))',
              }}
            >
              Bluff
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

        {/* Right Column: Grand 3D Mahogany-Emerald Oval Medallion + Interactive 5-Card Royal Fan */}
        <div className="home-hero-right order-1 flex items-center justify-center lg:order-2 lg:col-span-6">
          {/* Desktop / Large Composition */}
          <div className="relative hidden h-[400px] w-[470px] items-center justify-center lg:flex">
            {/* Warm golden halo behind royal cards */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2 h-60 w-84 rounded-full bg-gold/18 blur-3xl"
            />

            {/* 3D Oval Mahogany & Emerald Felt Table Medallion with fine gold inlay */}
            <div
              aria-hidden="true"
              className="absolute bottom-3 h-[214px] w-[438px] overflow-hidden rounded-[50%] border-[14px] border-[#4C2C1B] bg-[radial-gradient(ellipse_at_50%_32%,#287852_0%,#154B33_62%,#0C2F20_100%)] shadow-[inset_0_0_0_2.5px_rgba(235,204,144,0.82),inset_0_16px_42px_rgba(0,0,0,0.48),0_12px_0_#2B160C,0_34px_64px_rgba(0,0,0,0.82)]"
            >
              <div className="absolute inset-4 rounded-[50%] border border-dashed border-gold/25" />
            </div>

            {/* Interactive Fanned 5-Card Approved SVG Royal Hand (unchanged card artwork) */}
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }
              }
              className="relative -mt-16 flex h-[244px] w-[410px] items-center justify-center"
            >
              {ROYAL_FAN.map((item, idx) => {
                const isHovered = hoveredCardId === item.id;
                return (
                  <motion.div
                    key={item.id}
                    initial={
                      reducedMotion
                        ? {
                          x: item.desktop.x,
                          y: item.desktop.y,
                          rotate: item.desktop.rot,
                          opacity: 1,
                        }
                        : { x: 0, y: 36, rotate: 0, opacity: 0, scale: 0.88 }
                    }
                    animate={{
                      x: item.desktop.x,
                      y: isHovered ? item.desktop.y - 16 : item.desktop.y,
                      rotate: item.desktop.rot,
                      opacity: 1,
                      scale: isHovered ? 1.04 : 1,
                    }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : {
                          type: 'spring',
                          stiffness: 260,
                          damping: 22,
                          delay: hoveredCardId ? 0 : 0.08 + idx * 0.06,
                        }
                    }
                    onMouseEnter={() => {
                      setHoveredCardId(item.id);
                    }}
                    onMouseLeave={() => {
                      setHoveredCardId(null);
                    }}
                    style={{
                      position: 'absolute',
                      zIndex: isHovered ? 10 : item.desktop.z,
                    }}
                    className={`cursor-default rounded-[6%] transition-shadow duration-200 ${isHovered
                      ? 'drop-shadow-[0_22px_30px_rgba(0,0,0,0.75)] ring-2 ring-gold-highlight/70'
                      : 'drop-shadow-[0_16px_26px_rgba(0,0,0,0.68)]'
                      }`}
                  >
                    {item.kind === 'face' && item.rank && item.suit ? (
                      <PlayingCard
                        card={{ id: item.id, rank: item.rank, suit: item.suit }}
                        study={APPROVED_TYPOGRAPHY_STUDY}
                        width={126}
                        interactive={false}
                      />
                    ) : (
                      <CardBack width={126} label="" />
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          </div>

          {/* Mobile & Tablet Compact Composition */}
          <div className="relative flex h-[178px] w-[284px] items-center justify-center sm:h-[208px] sm:w-[324px] lg:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1 h-28 w-48 rounded-full bg-gold/18 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-1 h-[104px] w-[262px] overflow-hidden rounded-[50%] border-[8px] border-[#4C2C1B] bg-[radial-gradient(ellipse_at_50%_32%,#287852_0%,#154B33_62%,#0C2F20_100%)] shadow-[inset_0_0_0_2px_rgba(235,204,144,0.78),inset_0_8px_22px_rgba(0,0,0,0.48),0_6px_0_#2B160C,0_18px_32px_rgba(0,0,0,0.72)] sm:h-[120px] sm:w-[300px]"
            >
              <div className="absolute inset-2.5 rounded-[50%] border border-dashed border-gold/25" />
            </div>
            <div className="relative -mt-7 flex h-[134px] w-[244px] items-center justify-center">
              {ROYAL_FAN.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={
                    reducedMotion
                      ? {
                        x: item.mobile.x,
                        y: item.mobile.y,
                        rotate: item.mobile.rot,
                        opacity: 1,
                      }
                      : { x: 0, y: 20, rotate: 0, opacity: 0, scale: 0.9 }
                  }
                  animate={{
                    x: item.mobile.x,
                    y: item.mobile.y,
                    rotate: item.mobile.rot,
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                        type: 'spring',
                        stiffness: 260,
                        damping: 22,
                        delay: 0.05 + idx * 0.05,
                      }
                  }
                  style={{
                    position: 'absolute',
                    zIndex: item.mobile.z,
                  }}
                  className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.62)]"
                >
                  {item.kind === 'face' && item.rank && item.suit ? (
                    <PlayingCard
                      card={{ id: item.id, rank: item.rank, suit: item.suit }}
                      study={APPROVED_TYPOGRAPHY_STUDY}
                      width={70}
                      interactive={false}
                    />
                  ) : (
                    <CardBack width={70} label="" />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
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
    </div>
  );
}
