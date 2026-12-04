import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type TouchEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { CardBack } from '../cards';
import { audioService } from '../presentation';
import { COLLECTOR_DECK, DEFAULT_COLLECTOR_CARD } from './collectorDeck';
import { CreatorCardFront } from './CreatorCardFront';
import { downloadCollectorCardPng } from './exportCollectorCardPng';
import type { SecretCardSourceGeometry } from './HomeRoyalFan';

export type CreatorOverlayPhase = 'idle' | 'opening' | 'open' | 'closing';

export interface CreatorCardOverlayProps {
  phase: CreatorOverlayPhase;
  sourceGeometry: SecretCardSourceGeometry | null;
  reducedMotion: boolean;
  /** Re-measures latest 5th card slot right before returning so orientation/resize stays accurate */
  onRemeasureSource: () => SecretCardSourceGeometry | null;
  onOpenComplete: () => void;
  onRequestClose: () => void;
  onCloseComplete: () => void;
}

interface ViewportMetrics {
  width: number;
  height: number;
  isShortLandscape: boolean;
  isCompactLandscape: boolean;
  isUltraShort: boolean;
  targetWidth: number;
  targetHeight: number;
  /** Exact Y center of the resting card within the viewport (accounts for top bar vs bottom nav) */
  cardRestCenterY: number;
}

const SLIDE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CARD_SWITCH_DURATION_MS = 330;

function computeViewportMetrics(): ViewportMetrics {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const height = typeof window !== 'undefined' ? window.innerHeight : 720;
  const isShortLandscape = width > height && height <= 500;
  const isCompactLandscape = width > height && height <= 380;

  // Reserve exact vertical chrome so card + top bar + bottom "Explore the Collection" + pagination fit 0px scroll
  const outerPadY = isCompactLandscape ? 12 : isShortLandscape ? 16 : 28;
  const topChromeH = isCompactLandscape ? 36 : isShortLandscape ? 42 : 52;
  const bottomChromeH = isCompactLandscape ? 50 : isShortLandscape ? 56 : 74;

  const availW = width - (width <= 360 ? 24 : 36);
  const availH = Math.max(180, height - outerPadY - topChromeH - bottomChromeH);

  let targetCap = 360;
  if (width >= 1600 && height >= 960) {
    targetCap = 380;
  } else if (width <= 600 && height >= width) {
    // Portrait smartphone target (320 -> 260, 360 -> 300, 390 -> 328, 430 -> 346)
    targetCap = Math.max(240, Math.min(346, width - 56));
  } else if (isShortLandscape) {
    targetCap = Math.max(150, Math.min(250, Math.floor((availH * 5) / 7)));
  }

  const targetWidth = Math.max(
    148,
    Math.min(targetCap, availW, Math.floor((availH * 5) / 7)),
  );
  const targetHeight = Math.round((targetWidth * 7) / 5);
  const isUltraShort = targetHeight <= 248;

  // Flex container centers [topChromeH + targetHeight + bottomChromeH]; compute card's exact center Y
  const totalBlockH = topChromeH + targetHeight + bottomChromeH;
  const blockTop = (height - totalBlockH) / 2;
  const cardRestCenterY = blockTop + topChromeH + targetHeight / 2;

  return {
    width,
    height,
    isShortLandscape,
    isCompactLandscape,
    isUltraShort,
    targetWidth,
    targetHeight,
    cardRestCenterY,
  };
}

/**
 * Cinema-Grade 3D Portal Overlay for the Bluff Master Collector's Edition Collection.
 * - Lifecycle: IDLE -> OPENING (820ms) -> OPEN <-> SWITCHING (330ms) -> CLOSING (620ms) -> IDLE.
 * - Directional card slide: simultaneous outgoing + incoming (+/-110% X, scale 0.96, +/-2deg tilt).
 * - Interactive mobile finger-follow swipe powered by MotionValues (0 React rerenders per drag frame).
 * - Permanent "Explore the Collection" navigation footer + 6 synchronized pagination indicators.
 * - Download HD PNG available on House Series cards (02–06); omitted on Jatin's Creator Card (01).
 * - Zero page/scroll shift on open/close via scrollbar-width compensation and preventScroll focus.
 */
export function CreatorCardOverlay({
  phase,
  sourceGeometry,
  reducedMotion,
  onRemeasureSource,
  onOpenComplete,
  onRequestClose,
  onCloseComplete,
}: CreatorCardOverlayProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const switchingRef = useRef(false);

  // High-frequency gesture tracking (refs + MotionValue — zero per-frame React state updates)
  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-260, 0, 260], [-3.2, 0, 3.2]);
  const dragScale = useTransform(dragX, [-260, 0, 260], [0.975, 1, 0.975]);
  const gestureRef = useRef<{
    active: boolean;
    locked: 'none' | 'horizontal' | 'vertical';
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastTime: number;
  }>({
    active: false,
    locked: 'none',
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
    lastTime: 0,
  });

  const [metrics, setMetrics] = useState<ViewportMetrics>(() => computeViewportMetrics());
  const [returnGeometry, setReturnGeometry] = useState<SecretCardSourceGeometry | null>(
    sourceGeometry,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [isSwitching, setIsSwitching] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadedFlash, setDownloadedFlash] = useState(false);

  const deckCount = COLLECTOR_DECK.length;
  const activeCard = COLLECTOR_DECK[activeIndex] ?? DEFAULT_COLLECTOR_CARD;
  const showDownload = activeCard.id !== 'jatin';

  // Reset to Card 01 (Jatin) whenever a fresh reveal opens
  useEffect(() => {
    if (phase === 'opening') {
      setActiveIndex(0);
      setSlideDir(1);
      setIsSwitching(false);
      switchingRef.current = false;
      setDownloadedFlash(false);
      dragX.set(0);
    }
    if (phase === 'closing' || phase === 'idle') {
      dragX.set(0);
      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }
      switchingRef.current = false;
      setIsSwitching(false);
    }
  }, [phase, dragX]);

  // Clean up any pending switch timer on unmount
  useEffect(
    () => () => {
      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
      }
    },
    [],
  );

  // Recompute target dimensions safely on resize / orientation change (preserves selected card)
  useEffect(() => {
    if (phase === 'idle') return;
    const handleResize = () => {
      setMetrics(computeViewportMetrics());
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [phase]);

  // Snapshot latest fan destination right when closing begins
  useLayoutEffect(() => {
    if (phase === 'opening') {
      setReturnGeometry(sourceGeometry);
    } else if (phase === 'closing') {
      const latest = onRemeasureSource();
      setReturnGeometry(latest ?? sourceGeometry);
    }
  }, [phase, sourceGeometry, onRemeasureSource]);

  // Phase completion timers matching exact 820ms open / 620ms close (150ms / 120ms reduced motion)
  useEffect(() => {
    if (phase === 'opening') {
      const t = setTimeout(onOpenComplete, reducedMotion ? 155 : 820);
      return () => {
        clearTimeout(t);
      };
    }
    if (phase === 'closing') {
      audioService.play('flip', `collector-close-${Date.now()}`);
      const t = setTimeout(onCloseComplete, reducedMotion ? 125 : 620);
      return () => {
        clearTimeout(t);
      };
    }
    return undefined;
  }, [phase, reducedMotion, onOpenComplete, onCloseComplete]);

  // Lock background scroll WITHOUT horizontal/vertical shift & mark #root inert
  useEffect(() => {
    if (phase === 'idle') return;
    const rootEl = document.getElementById('root');
    const prevInert = rootEl?.inert ?? false;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    if (rootEl) {
      rootEl.inert = true;
    }
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';

    return () => {
      if (rootEl) {
        rootEl.inert = prevInert;
      }
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [phase]);

  // Move focus into dialog when OPEN without scrolling the underlying page
  useEffect(() => {
    if (phase === 'open') {
      closeBtnRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const commitCardSwitch = useCallback(
    (nextIndex: number, direction: 1 | -1) => {
      if (deckCount <= 1 || phase !== 'open' || switchingRef.current) return;
      if (nextIndex === activeIndex) return;

      switchingRef.current = true;
      setIsSwitching(true);
      setSlideDir(direction);
      setActiveIndex(nextIndex);
      setDownloadedFlash(false);
      dragX.set(0);
      audioService.play('slide', `collector-slide-${Date.now()}`);
      audioService.vibrate('select');

      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
      }
      switchTimerRef.current = setTimeout(
        () => {
          switchingRef.current = false;
          setIsSwitching(false);
          switchTimerRef.current = null;
        },
        reducedMotion ? 130 : CARD_SWITCH_DURATION_MS,
      );
    },
    [activeIndex, deckCount, dragX, phase, reducedMotion],
  );

  const goPrevCard = useCallback(() => {
    const prev = (activeIndex - 1 + deckCount) % deckCount;
    commitCardSwitch(prev, -1);
  }, [activeIndex, commitCardSwitch, deckCount]);

  const goNextCard = useCallback(() => {
    const next = (activeIndex + 1) % deckCount;
    commitCardSwitch(next, 1);
  }, [activeIndex, commitCardSwitch, deckCount]);

  const goToCardIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx === activeIndex) return;
      const dir: 1 | -1 = targetIdx > activeIndex ? 1 : -1;
      commitCardSwitch(targetIdx, dir);
    },
    [activeIndex, commitCardSwitch],
  );

  const handleDownloadPng = useCallback(async () => {
    if (downloading || phase !== 'open' || !showDownload) return;
    setDownloading(true);
    try {
      await downloadCollectorCardPng(activeCard);
      setDownloadedFlash(true);
      setTimeout(() => {
        setDownloadedFlash(false);
      }, 1_600);
    } finally {
      setDownloading(false);
    }
  }, [activeCard, downloading, phase, showDownload]);

  // Keyboard Escape, ArrowLeft/ArrowRight deck switch & focus trap inside dialog
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (phase === 'idle') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onRequestClose();
        return;
      }
      if (event.key === 'ArrowRight' && phase === 'open') {
        event.preventDefault();
        goNextCard();
        return;
      }
      if (event.key === 'ArrowLeft' && phase === 'open') {
        event.preventDefault();
        goPrevCard();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) {
          event.preventDefault();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    },
    [phase, onRequestClose, goNextCard, goPrevCard],
  );

  useEffect(() => {
    if (phase === 'idle') return;
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, handleKeyDown]);

  // Interactive finger-follow swipe handlers (MotionValue — 0 React re-renders during drag)
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (phase !== 'open' || switchingRef.current || deckCount <= 1) return;
    // Do not hijack taps directly starting on interactive links or buttons
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button')) return;

    const touch = e.touches[0];
    if (!touch) return;
    const now = performance.now();
    gestureRef.current = {
      active: true,
      locked: 'none',
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: now,
      lastX: touch.clientX,
      lastTime: now,
    };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || phase !== 'open' || switchingRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;

    const deltaX = touch.clientX - g.startX;
    const deltaY = touch.clientY - g.startY;

    if (g.locked === 'none') {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      g.locked = Math.abs(deltaX) > Math.abs(deltaY) * 1.15 ? 'horizontal' : 'vertical';
    }

    if (g.locked !== 'horizontal') return;

    g.lastX = touch.clientX;
    g.lastTime = performance.now();

    if (!reducedMotion) {
      // Gentle finger-follow damped gently past 55% of card width
      const maxDrag = metrics.targetWidth * 0.65;
      const clamped = Math.max(-maxDrag, Math.min(maxDrag, deltaX * 0.88));
      dragX.set(clamped);
    }
  };

  const handleTouchEnd = () => {
    const g = gestureRef.current;
    if (!g.active) return;
    const wasHorizontal = g.locked === 'horizontal';
    const totalDx = g.lastX - g.startX;
    const elapsedMs = Math.max(40, g.lastTime - g.startTime);
    const avgVelocity = (totalDx / elapsedMs) * 1000;
    g.active = false;
    g.locked = 'none';

    if (!wasHorizontal || phase !== 'open' || switchingRef.current) {
      if (dragX.get() !== 0) {
        void animate(dragX, 0, { duration: 0.2, ease: SLIDE_EASE });
      }
      return;
    }

    const distanceThreshold = Math.max(42, metrics.targetWidth * 0.2);
    const minFlickDistance = 28;
    const velocityThreshold = 500;
    const committedNext =
      totalDx <= -distanceThreshold ||
      (totalDx <= -minFlickDistance && avgVelocity <= -velocityThreshold);
    const committedPrev =
      totalDx >= distanceThreshold ||
      (totalDx >= minFlickDistance && avgVelocity >= velocityThreshold);

    if (committedNext) {
      goNextCard();
    } else if (committedPrev) {
      goPrevCard();
    } else {
      // Smoothly return canceled/short swipe to center (180–220ms)
      void animate(dragX, 0, { duration: 0.2, ease: SLIDE_EASE });
    }
  };

  if (phase === 'idle' || typeof document === 'undefined') {
    return null;
  }

  const activeSource = (phase === 'closing' ? returnGeometry : sourceGeometry) ?? {
    cx: metrics.width / 2,
    cy: metrics.cardRestCenterY,
    width: 126,
    height: 176,
    rotDeg: 28,
  };

  const dx = activeSource.cx - metrics.width / 2;
  const dy = activeSource.cy - metrics.cardRestCenterY;
  const sourceScale = Math.max(0.15, Math.min(1, activeSource.width / metrics.targetWidth));
  const isClosing = phase === 'closing';
  const isOpen = phase === 'open';
  const isAnimating = phase === 'opening' || phase === 'closing';
  const deckCounterLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(deckCount).padStart(2, '0')}`;
  const slideTiltDeg = metrics.isShortLandscape ? 0.8 : 2;
  const slideDistancePx = Math.round(metrics.targetWidth * 1.1);

  // Navigation & controls fade in 700–820ms on open, fade out 0–100ms on close (§4 & §5)
  const controlsTransition = reducedMotion
    ? { duration: isClosing ? 0.1 : 0.14 }
    : isClosing
      ? { duration: 0.1, delay: 0, ease: [0.2, 0, 0, 1] as const }
      : { duration: 0.14, delay: 0.68, ease: SLIDE_EASE };

  const cardSlideVariants = {
    enter: (dir: 1 | -1) =>
      reducedMotion
        ? { opacity: 0, x: 0, scale: 1, rotateZ: 0 }
        : {
            opacity: 0,
            x: dir * slideDistancePx,
            scale: 0.96,
            rotateZ: dir * slideTiltDeg,
          },
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
      rotateZ: 0,
    },
    exit: (dir: 1 | -1) =>
      reducedMotion
        ? { opacity: 0, x: 0, scale: 1, rotateZ: 0 }
        : {
            opacity: 0,
            x: -dir * slideDistancePx,
            scale: 0.96,
            rotateZ: -dir * slideTiltDeg,
          },
  };

  const frontContent = (
    <motion.div
      className="relative h-full w-full"
      style={
        reducedMotion
          ? undefined
          : {
              x: dragX,
              rotateZ: dragRotate,
              scale: dragScale,
              touchAction: 'pan-y',
            }
      }
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <AnimatePresence initial={false} custom={slideDir}>
        <motion.div
          key={activeCard.id}
          custom={slideDir}
          variants={cardSlideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            duration: reducedMotion ? 0.14 : CARD_SWITCH_DURATION_MS / 1000,
            ease: SLIDE_EASE,
          }}
          style={{
            position: 'absolute',
            inset: 0,
            willChange: isSwitching ? 'transform, opacity' : 'auto',
          }}
        >
          <CreatorCardFront
            card={activeCard}
            headingId={headingId}
            interactive={isOpen && !isSwitching}
            showRevealGlint={phase === 'opening' && activeIndex === 0}
            ultraShort={metrics.isUltraShort}
          />
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );

  const actionBtnSize = metrics.isCompactLandscape ? 'h-9 w-9' : 'h-11 w-11';
  const navArrowSize = metrics.isCompactLandscape ? 'h-8 w-8' : 'h-9 w-9';

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      data-testid="creator-card-overlay"
      data-overlay-phase={isSwitching ? 'switching' : phase}
      onClick={onRequestClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
      style={{
        paddingTop: 'max(8px, var(--safe-top))',
        paddingBottom: 'max(8px, var(--safe-bottom))',
        paddingLeft: 'max(10px, var(--safe-left))',
        paddingRight: 'max(10px, var(--safe-right))',
      }}
    >
      {/* 1. Separate Backdrop Layer — obsidian + static emerald radial tint, NO expensive full-screen blur */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: isClosing ? 0 : 1 }}
        transition={
          reducedMotion
            ? { duration: isClosing ? 0.12 : 0.15 }
            : isClosing
              ? { delay: 0.12, duration: 0.38, ease: [0.2, 0, 0, 1] }
              : { delay: 0.06, duration: 0.32, ease: [0.2, 0, 0, 1] }
        }
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(22, 75, 53, 0.28) 0%, rgba(11, 20, 18, 0.82) 70%, rgba(11, 20, 18, 0.88) 100%)',
          willChange: isAnimating ? 'opacity' : 'auto',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* 2. Centered Collection Frame: Top Controls + 5:7 Card Stage + Permanent Explore Footer */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Top Bar: Counter left, Download (House Series 02-06 only) + Close right */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isClosing ? 0 : 1 }}
          transition={controlsTransition}
          style={{
            width: `${Math.max(metrics.targetWidth, Math.min(metrics.width - 28, 224))}px`,
            height: `${metrics.isCompactLandscape ? 36 : metrics.isShortLandscape ? 42 : 52}px`,
          }}
          className="flex items-center justify-between pb-1.5"
        >
          <span
            data-testid="collector-deck-counter"
            style={{ fontFamily: 'var(--font-mono)' }}
            className="select-none rounded-full border border-[#D6B77B]/40 bg-[#0B2117]/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#D6B77B]"
          >
            {deckCounterLabel}
          </span>

          <div className="flex items-center gap-2">
            {showDownload ? (
              <button
                type="button"
                data-testid="creator-card-download"
                aria-label={`Download ${activeCard.name} collector card as PNG`}
                title="Download HD PNG"
                disabled={!isOpen || downloading}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDownloadPng();
                }}
                className={`flex ${actionBtnSize} shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6B77B]/65 bg-[#0B2117]/95 text-[#F0D69E] shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform duration-100 hover:border-[#F0D69E] hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-95 disabled:opacity-60`}
              >
                {downloadedFlash ? (
                  <Check className="h-4 w-4 text-[#7AE5A6]" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}

            <button
              ref={closeBtnRef}
              type="button"
              data-testid="creator-card-close"
              aria-label="Close collector card collection"
              onClick={(e) => {
                e.stopPropagation();
                onRequestClose();
              }}
              className={`flex ${actionBtnSize} shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6B77B]/65 bg-[#0B2117]/95 text-[#F0D69E] shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform duration-100 hover:border-[#F0D69E] hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-95`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {/* 3. 3D Stage & Card Position/Flip Wrappers (exact measured source -> viewport center) */}
        <div
          className="creator-card-stage relative"
          style={{
            width: `${metrics.targetWidth}px`,
            height: `${metrics.targetHeight}px`,
          }}
        >
          {reducedMotion ? (
            /* Reduced-motion direct center fade (150ms in / 120ms out, zero travel or Y-flip) */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isClosing ? 0 : 1 }}
              transition={{ duration: isClosing ? 0.12 : 0.15, ease: 'easeOut' }}
              className="creator-card relative h-full w-full"
              style={{ width: `${metrics.targetWidth}px`, height: `${metrics.targetHeight}px` }}
            >
              {frontContent}
            </motion.div>
          ) : (
            /* Outer Position Wrapper: 820ms cinematic lift -> glide -> settle / 620ms return glide */
            <motion.div
              className="h-full w-full"
              style={{ willChange: isAnimating ? 'transform' : 'auto' }}
              initial={{
                x: dx,
                y: dy,
                scale: sourceScale,
                rotateZ: activeSource.rotDeg,
              }}
              animate={
                isClosing
                  ? {
                      x: dx,
                      y: dy,
                      scale: sourceScale,
                      rotateZ: activeSource.rotDeg,
                    }
                  : {
                      x: 0,
                      y: 0,
                      scale: 1,
                      rotateZ: 0,
                    }
              }
              transition={
                isOpen
                  ? { duration: 0 }
                  : isClosing
                    ? {
                        duration: 0.54,
                        delay: 0.08,
                        ease: SLIDE_EASE,
                      }
                    : {
                        duration: 0.74,
                        delay: 0.06,
                        ease: SLIDE_EASE,
                      }
              }
            >
              {/* Inner 3D Flip Wrapper: rotateY ONLY (preserve-3d free of opacity/clip/filter) */}
              <motion.div
                className="creator-card-flipper"
                style={{ willChange: isAnimating ? 'transform' : 'auto' }}
                initial={{ rotateY: 0 }}
                animate={{ rotateY: isClosing ? 0 : 180 }}
                transition={
                  isOpen
                    ? { duration: 0 }
                    : isClosing
                      ? {
                          duration: 0.38,
                          delay: 0.06,
                          ease: [0.45, 0, 0.55, 1],
                        }
                      : {
                          duration: 0.56,
                          delay: 0.14,
                          ease: [0.45, 0, 0.55, 1],
                        }
                }
              >
                {/* Back Face (0deg): Existing Approved CardBack Artwork */}
                <div
                  aria-hidden="true"
                  className="creator-card-face flex items-center justify-center"
                >
                  <CardBack width={metrics.targetWidth} label="" />
                </div>

                {/* Front Face (180deg): Directional Sliding Collector's Edition Card Deck */}
                <div
                  className="creator-card-face creator-card-front creator-card"
                  style={{
                    width: `${metrics.targetWidth}px`,
                    height: `${metrics.targetHeight}px`,
                  }}
                >
                  {frontContent}
                </div>
              </motion.div>
            </motion.div>
          )}
        </div>

        {/* 4. Permanent Navigation Footer: [‹] Explore the Collection [›] + 6 Pagination Indicators */}
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: isClosing ? 0 : 1, y: 0 }}
          transition={controlsTransition}
          onClick={(e) => {
            e.stopPropagation();
          }}
          style={{
            height: `${metrics.isCompactLandscape ? 50 : metrics.isShortLandscape ? 56 : 74}px`,
          }}
          className="flex flex-col items-center justify-center gap-1.5 pt-2"
        >
          {/* Row 1: Arrows + Permanent Champagne Gold Label */}
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              data-testid="collector-deck-prev"
              aria-label="Previous card in collection"
              disabled={!isOpen || isSwitching}
              onClick={goPrevCard}
              className={`flex ${navArrowSize} cursor-pointer items-center justify-center rounded-full border border-[#D6B77B]/55 bg-[#0B2117]/90 text-[#D6B77B] transition-all duration-100 hover:border-[#F0D69E] hover:bg-[#143326] hover:text-[#F0D69E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-92 disabled:opacity-60`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <span
              data-testid="collector-nav-label"
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: metrics.isCompactLandscape ? '11.5px' : '13px',
              }}
              className="select-none whitespace-nowrap font-medium tracking-[0.04em] text-[#D6B77B]"
            >
              Explore the Collection
            </span>

            <button
              type="button"
              data-testid="collector-deck-next"
              aria-label="Next card in collection"
              disabled={!isOpen || isSwitching}
              onClick={goNextCard}
              className={`flex ${navArrowSize} cursor-pointer items-center justify-center rounded-full border border-[#D6B77B]/55 bg-[#0B2117]/90 text-[#D6B77B] transition-all duration-100 hover:border-[#F0D69E] hover:bg-[#143326] hover:text-[#F0D69E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-92 disabled:opacity-60`}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Row 2: 6 Synchronized Pagination Indicators (● ● ━ ● ● ●) */}
          <div
            role="tablist"
            aria-label="Collector card pagination"
            data-testid="collector-pagination"
            className="flex items-center justify-center gap-1.5"
          >
            {COLLECTOR_DECK.map((entry, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View card ${idx + 1} of ${deckCount}: ${entry.name}`}
                  data-testid={`collector-dot-${idx}`}
                  data-active={isActive ? 'true' : 'false'}
                  disabled={!isOpen || isSwitching}
                  onClick={() => {
                    goToCardIndex(idx);
                  }}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] ${
                    isActive
                      ? 'w-6 bg-[#D6B77B]'
                      : 'w-1.5 bg-[#2A5945] hover:bg-[#49876B]'
                  }`}
                />
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>,
    document.body,
  );
}
