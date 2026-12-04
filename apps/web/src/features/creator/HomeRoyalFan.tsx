import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { motion } from 'motion/react';
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard } from '../cards';

export interface FanCardSpec {
  id: string;
  kind: 'face' | 'back';
  rank?: 'A' | 'Q' | 'K' | 'J';
  suit?: 'spades' | 'hearts' | 'clubs' | 'diamonds';
  desktop: { x: number; y: number; rot: number; z: number };
  mobile: { x: number; y: number; rot: number; z: number };
  /** Exact per-card breathing motion values (easteregg.md §6) */
  motion: {
    desktopLiftPx: number;
    mobileLiftPx: number;
    swayDeg: number;
    phaseMs: number;
  };
}

export interface SecretCardSourceGeometry {
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotDeg: number;
}

export interface HomeRoyalFanHandle {
  measureSecretCard: () => SecretCardSourceGeometry | null;
  focusTrigger: () => void;
}

export interface HomeRoyalFanProps {
  reducedMotion: boolean;
  /** True whenever CreatorCardOverlay is OPENING, OPEN, or CLOSING */
  overlayActive: boolean;
  onRevealSecret: (source: SecretCardSourceGeometry) => void;
  fanHandleRef?: Ref<HomeRoyalFanHandle>;
}

const ROYAL_FAN: readonly FanCardSpec[] = [
  {
    id: 'hero-as',
    kind: 'face',
    rank: 'A',
    suit: 'spades',
    desktop: { x: -138, y: 24, rot: -26, z: 1 },
    mobile: { x: -74, y: 14, rot: -24, z: 1 },
    motion: { desktopLiftPx: 5, mobileLiftPx: 2.5, swayDeg: -0.35, phaseMs: 0 },
  },
  {
    id: 'hero-qh',
    kind: 'face',
    rank: 'Q',
    suit: 'hearts',
    desktop: { x: -69, y: -4, rot: -12, z: 2 },
    mobile: { x: -37, y: -2, rot: -11, z: 2 },
    motion: { desktopLiftPx: 6, mobileLiftPx: 3, swayDeg: 0.25, phaseMs: -480 },
  },
  {
    id: 'hero-kc',
    kind: 'face',
    rank: 'K',
    suit: 'clubs',
    desktop: { x: 0, y: -16, rot: 0, z: 3 },
    mobile: { x: 0, y: -9, rot: 0, z: 3 },
    motion: { desktopLiftPx: 7, mobileLiftPx: 3.5, swayDeg: 0.15, phaseMs: -960 },
  },
  {
    id: 'hero-jd',
    kind: 'face',
    rank: 'J',
    suit: 'diamonds',
    desktop: { x: 69, y: -4, rot: 13, z: 4 },
    mobile: { x: 37, y: -2, rot: 12, z: 4 },
    motion: { desktopLiftPx: 6, mobileLiftPx: 3, swayDeg: -0.25, phaseMs: -1440 },
  },
  {
    id: 'hero-back',
    kind: 'back',
    desktop: { x: 134, y: 26, rot: 28, z: 5 },
    mobile: { x: 72, y: 15, rot: 26, z: 5 },
    motion: { desktopLiftPx: 7, mobileLiftPx: 3.5, swayDeg: 0.4, phaseMs: -1920 },
  },
];

function extractRotationDeg(el: HTMLElement, fallbackDeg: number): number {
  let totalDeg = 0;
  let current: HTMLElement | null = el;
  let foundMatrix = false;

  // Walk up from button through breathing & fan placement wrappers (bounded depth 4)
  for (let depth = 0; depth < 4 && current; depth += 1) {
    const tf = window.getComputedStyle(current).transform;
    if (tf && tf !== 'none') {
      const m = tf.match(/^matrix\(([^)]+)\)$/);
      if (m?.[1]) {
        const parts = m[1].split(',').map((v) => Number.parseFloat(v.trim()));
        const a = parts[0];
        const b = parts[1];
        if (a !== undefined && b !== undefined && !Number.isNaN(a) && !Number.isNaN(b)) {
          totalDeg += Math.atan2(b, a) * (180 / Math.PI);
          foundMatrix = true;
        }
      }
    }
    current = current.parentElement;
  }

  return foundMatrix ? totalDeg : fallbackDeg;
}

/**
 * Existing Home 5-Card Royal Fan + 3D Mahogany-Emerald Oval Medallion (easteregg.md §4, §6, §7).
 * - Preserves exact existing artwork, geometry, and responsive desktop/mobile compositions.
 * - Synchronized gentle CSS breathing on all 5 cards (6400ms desktop / 7200ms mobile),
 *   automatically paused when document is hidden, fan is offscreen, overlay is active, or reduced motion is on.
 * - Only the 5th face-down card is an accessible native button with rare 650ms gold foil glint.
 */
export function HomeRoyalFan({
  reducedMotion,
  overlayActive,
  onRevealSecret,
  fanHandleRef,
}: HomeRoyalFanProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const desktopTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [docHidden, setDocHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [inView, setInView] = useState(true);
  const [glintNonce, setGlintNonce] = useState(0);

  // Track tab visibility to pause decorative loops & glint timers
  useEffect(() => {
    const onVisChange = () => {
      setDocHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  // Pause breathing when fan scrolls offscreen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const fanPaused = reducedMotion || overlayActive || docHidden || !inView;

  // Discovery Hint: first gold foil glint after 5000ms, then every 14000-18000ms (easteregg.md §7)
  useEffect(() => {
    if (fanPaused) {
      setGlintNonce(0);
      return;
    }

    let scheduleTimer: ReturnType<typeof setTimeout> | null = null;
    let clearTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const triggerGlint = () => {
      if (cancelled) return;
      setGlintNonce((n) => n + 1);
      clearTimer = setTimeout(() => {
        if (!cancelled) setGlintNonce(0);
      }, 680);
      const nextDelay = 14_000 + Math.round(Math.random() * 4_000);
      scheduleTimer = setTimeout(triggerGlint, nextDelay);
    };

    scheduleTimer = setTimeout(triggerGlint, 5_000);

    return () => {
      cancelled = true;
      if (scheduleTimer) clearTimeout(scheduleTimer);
      if (clearTimer) clearTimeout(clearTimer);
    };
  }, [fanPaused]);

  const getActiveTrigger = useCallback((): {
    button: HTMLButtonElement;
    fallbackRot: number;
  } | null => {
    const desktopBtn = desktopTriggerRef.current;
    if (desktopBtn && desktopBtn.offsetWidth > 0 && desktopBtn.offsetHeight > 0) {
      return { button: desktopBtn, fallbackRot: 28 };
    }
    const mobileBtn = mobileTriggerRef.current;
    if (mobileBtn && mobileBtn.offsetWidth > 0 && mobileBtn.offsetHeight > 0) {
      return { button: mobileBtn, fallbackRot: 26 };
    }
    return null;
  }, []);

  const measureSecretCard = useCallback((): SecretCardSourceGeometry | null => {
    const active = getActiveTrigger();
    if (!active) return null;
    const { button, fallbackRot } = active;
    const rect = button.getBoundingClientRect();
    // Use untransformed layout dimensions so scale is never distorted by card rotation (easteregg.md §8)
    const width = button.offsetWidth || rect.width;
    const height = button.offsetHeight || rect.height;
    return {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      width,
      height,
      rotDeg: extractRotationDeg(button, fallbackRot),
    };
  }, [getActiveTrigger]);

  const focusTrigger = useCallback(() => {
    const active = getActiveTrigger();
    active?.button.focus({ preventScroll: true });
  }, [getActiveTrigger]);

  useImperativeHandle(
    fanHandleRef,
    () => ({
      measureSecretCard,
      focusTrigger,
    }),
    [measureSecretCard, focusTrigger],
  );

  const handleActivateSecret = () => {
    if (overlayActive) return;
    const source = measureSecretCard();
    if (!source) return;
    onRevealSecret(source);
  };

  const renderCardSlot = (item: FanCardSpec, idx: number, variant: 'desktop' | 'mobile') => {
    const isDesktop = variant === 'desktop';
    const pos = isDesktop ? item.desktop : item.mobile;
    const cardWidth = isDesktop ? 126 : 70;
    const isSecret = item.kind === 'back';

    const breatheStyle = {
      '--lift': `-${isDesktop ? item.motion.desktopLiftPx : item.motion.mobileLiftPx}px`,
      '--sway': `${item.motion.swayDeg}deg`,
      '--phase': `${item.motion.phaseMs}ms`,
      '--period': isDesktop ? '6400ms' : '7200ms',
      '--breathe-scale': isDesktop ? '1.006' : '1',
    } as CSSProperties;

    return (
      <motion.div
        key={`${variant}-${item.id}`}
        initial={
          reducedMotion
            ? { x: pos.x, y: pos.y, rotate: pos.rot, opacity: 1 }
            : {
                x: 0,
                y: isDesktop ? 36 : 20,
                rotate: 0,
                opacity: 0,
                scale: isDesktop ? 0.88 : 0.9,
              }
        }
        animate={{
          x: pos.x,
          y: pos.y,
          rotate: pos.rot,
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
                delay: (isDesktop ? 0.08 : 0.05) + idx * (isDesktop ? 0.06 : 0.05),
              }
        }
        style={{
          position: 'absolute',
          zIndex: pos.z,
        }}
      >
        {/* Separate CSS breathing wrapper (easteregg.md §6: y + rotateZ only, paused via .fan-paused) */}
        <div className="fan-card-motion" style={breatheStyle}>
          {isSecret ? (
            <button
              ref={isDesktop ? desktopTriggerRef : mobileTriggerRef}
              type="button"
              data-testid={
                isDesktop
                  ? 'secret-creator-card-trigger-desktop'
                  : 'secret-creator-card-trigger-mobile'
              }
              aria-label="Reveal secret creator card"
              aria-hidden={overlayActive ? 'true' : undefined}
              tabIndex={overlayActive ? -1 : 0}
              onClick={handleActivateSecret}
              style={{
                visibility: overlayActive ? 'hidden' : 'visible',
              }}
              className="secret-card-trigger group relative block cursor-pointer rounded-[6%] p-0 transition-transform duration-90 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#F0D69E]"
            >
              {/* Separate hover-lift wrapper (active only on @media (hover: hover)) */}
              <div className="secret-card-hover-layer relative overflow-hidden rounded-[6%] transition-transform duration-200 ease-out">
                <CardBack width={cardWidth} label="" />

                {/* Rare 650ms upper-right diagonal foil glint hint (easteregg.md §7) */}
                {glintNonce > 0 && !fanPaused ? (
                  <span
                    key={`glint-${variant}-${glintNonce}`}
                    aria-hidden="true"
                    className="foil-hint-active pointer-events-none absolute -top-2 -right-3 h-[56%] w-[52%] rounded-full bg-gradient-to-br from-transparent via-[#F0D69E] to-transparent"
                  />
                ) : null}
              </div>
            </button>
          ) : (
            <div className="royal-card-hover-wrap select-none">
              <div className="royal-card-hover-layer transition-transform duration-200 ease-out">
                {item.rank && item.suit ? (
                  <PlayingCard
                    card={{ id: item.id, rank: item.rank, suit: item.suit }}
                    study={APPROVED_TYPOGRAPHY_STUDY}
                    width={cardWidth}
                    interactive={false}
                  />
                ) : null}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div
      ref={containerRef}
      data-testid="home-royal-fan"
      data-fan-paused={fanPaused ? 'true' : 'false'}
      className={`home-hero-right order-1 flex w-full min-w-0 items-center justify-center lg:order-2 lg:col-span-6 ${
        fanPaused ? 'fan-paused' : ''
      }`}
    >
      {/* Desktop / Large Composition (unchanged layout & medallion) */}
      <div className="relative hidden h-[400px] w-[470px] items-center justify-center lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 h-60 w-84 rounded-full bg-gold/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-3 h-[214px] w-[438px] overflow-hidden rounded-[50%] border-[14px] border-[#4C2C1B] bg-[radial-gradient(ellipse_at_50%_32%,#287852_0%,#154B33_62%,#0C2F20_100%)] shadow-[inset_0_0_0_2.5px_rgba(235,204,144,0.82),inset_0_16px_42px_rgba(0,0,0,0.48),0_12px_0_#2B160C,0_34px_64px_rgba(0,0,0,0.82)]"
        >
          <div className="absolute inset-4 rounded-[50%] border border-dashed border-gold/25" />
        </div>
        <div className="relative -mt-16 flex h-[244px] w-[410px] items-center justify-center">
          {ROYAL_FAN.map((item, idx) => renderCardSlot(item, idx, 'desktop'))}
        </div>
      </div>

      {/* Mobile & Tablet Compact Composition (unchanged layout & medallion) */}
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
          {ROYAL_FAN.map((item, idx) => renderCardSlot(item, idx, 'mobile'))}
        </div>
      </div>
    </div>
  );
}
