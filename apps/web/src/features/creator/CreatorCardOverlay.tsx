import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { CardBack } from '../cards';
import { CreatorCardFront } from './CreatorCardFront';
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
  isUltraShort: boolean;
  targetWidth: number;
  targetHeight: number;
}

function computeViewportMetrics(): ViewportMetrics {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const height = typeof window !== 'undefined' ? window.innerHeight : 720;
  const isShortLandscape = width > height && height <= 500;
  const isUltraShort = height <= 310;

  let targetCap = 360;
  if (width <= 600 && height >= width) {
    // Portrait mobile target (320x568 -> 280, 360x640 -> 300, 390x844 -> 330)
    targetCap = Math.max(260, Math.min(330, width - 60));
  } else if (isShortLandscape) {
    // Landscape mobile target (667x375 -> 230, 844x390 -> 240, 932x430 -> 260)
    targetCap = Math.max(175, Math.min(260, Math.round(height * 0.6154)));
  }

  const availW = isShortLandscape ? width - 132 : width - 32;
  const availH = isShortLandscape ? height - 28 : height - 118;
  const targetWidth = Math.max(
    160,
    Math.min(targetCap, availW, Math.floor((availH * 5) / 7)),
  );
  const targetHeight = Math.round((targetWidth * 7) / 5);

  return {
    width,
    height,
    isShortLandscape,
    isUltraShort,
    targetWidth,
    targetHeight,
  };
}

/**
 * 3D Portal Reveal & Return Overlay for the Secret 5th Creator Card (easteregg.md §4, §8, §9, §10).
 * - Opening choreography: exact 820ms (lift -> glide/scale 1.015 -> Y-flip 0->180deg -> reveal glint -> settle).
 * - Closing choreography: exact 620ms (disable links -> Y-flip 180->0deg -> glide to latest slot -> restore).
 * - Reduced motion: 150ms fade in / 120ms fade out directly at center.
 * - Full dialog accessibility: inert background, scroll lock without shift, focus trap, Escape, outside tap.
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

  const [metrics, setMetrics] = useState<ViewportMetrics>(() => computeViewportMetrics());
  const [returnGeometry, setReturnGeometry] = useState<SecretCardSourceGeometry | null>(
    sourceGeometry,
  );

  // Recompute target dimensions safely on resize / orientation change (never per-frame)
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
      const t = setTimeout(onCloseComplete, reducedMotion ? 125 : 620);
      return () => {
        clearTimeout(t);
      };
    }
    return undefined;
  }, [phase, reducedMotion, onOpenComplete, onCloseComplete]);

  // Lock background scroll without layout shift & mark #root inert while overlay is mounted
  useEffect(() => {
    if (phase === 'idle') return;
    const rootEl = document.getElementById('root');
    const prevInert = rootEl?.inert ?? false;
    const prevOverflow = document.body.style.overflow;

    if (rootEl) {
      rootEl.inert = true;
    }
    document.body.style.overflow = 'hidden';

    return () => {
      if (rootEl) {
        rootEl.inert = prevInert;
      }
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Move focus into dialog as soon as it becomes OPEN
  useEffect(() => {
    if (phase === 'open') {
      closeBtnRef.current?.focus();
    }
  }, [phase]);

  // Keyboard Escape + focus trap inside dialog
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (phase === 'idle') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onRequestClose();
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
    [phase, onRequestClose],
  );

  useEffect(() => {
    if (phase === 'idle') return;
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, handleKeyDown]);

  if (phase === 'idle' || typeof document === 'undefined') {
    return null;
  }

  const activeSource = (phase === 'closing' ? returnGeometry : sourceGeometry) ?? {
    cx: metrics.width / 2,
    cy: metrics.height / 2,
    width: 126,
    height: 176,
    rotDeg: 28,
  };

  const targetCx = metrics.width / 2;
  const targetCy = metrics.height / 2;
  const dx = activeSource.cx - targetCx;
  const dy = activeSource.cy - targetCy;
  const sourceScale = Math.max(0.15, Math.min(1, activeSource.width / metrics.targetWidth));
  const isClosing = phase === 'closing';
  const isOpen = phase === 'open';
  const isAnimating = phase === 'opening' || phase === 'closing';

  const closeButton = (
    <motion.button
      ref={closeBtnRef}
      type="button"
      data-testid="creator-card-close"
      aria-label="Close creator card"
      onClick={(e) => {
        e.stopPropagation();
        onRequestClose();
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: isClosing ? 0 : 1, scale: isClosing ? 0.9 : 1 }}
      transition={{
        duration: reducedMotion ? 0.12 : 0.22,
        delay: reducedMotion || isClosing ? 0 : 0.34,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6B77B]/65 bg-[#0B2117]/95 text-[#F0D69E] shadow-[0_6px_18px_rgba(0,0,0,0.55)] transition-colors hover:border-[#F0D69E] hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E]"
    >
      <X className="h-5 w-5" aria-hidden="true" />
    </motion.button>
  );

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      data-testid="creator-card-overlay"
      data-overlay-phase={phase}
      onClick={onRequestClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{
        paddingTop: 'max(12px, var(--safe-top))',
        paddingBottom: 'max(12px, var(--safe-bottom))',
        paddingLeft: 'max(12px, var(--safe-left))',
        paddingRight: 'max(12px, var(--safe-right))',
      }}
    >
      {/* 1. Separate Backdrop Layer — obsidian 80% + static emerald radial tint, NO expensive full-screen blur */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: isClosing ? 0 : 1 }}
        transition={
          reducedMotion
            ? { duration: isClosing ? 0.12 : 0.15 }
            : isClosing
              ? { delay: 0.08, duration: 0.42, ease: [0.22, 1, 0.36, 1] }
              : { delay: 0.04, duration: 0.36, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(22, 75, 53, 0.28) 0%, rgba(11, 20, 18, 0.82) 70%, rgba(11, 20, 18, 0.88) 100%)',
          willChange: isAnimating ? 'opacity' : 'auto',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* 2. Dead-Center 3D Stage (card rests at exact viewport 50%/50% for zero handoff jump!) */}
      <div
        className="creator-card-stage relative z-10"
        style={{
          width: `${metrics.targetWidth}px`,
          height: `${metrics.targetHeight}px`,
        }}
      >
        {/* Close Control anchored outside the 3D card stage so card stays dead-center */}
        <div
          className={`absolute z-20 ${
            metrics.isShortLandscape ? 'top-0 -right-[56px]' : '-top-[54px] right-0'
          }`}
        >
          {closeButton}
        </div>

        {reducedMotion ? (
          /* Reduced-motion direct center fade (150ms in / 120ms out, zero travel or Y-flip) */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: isClosing ? 0 : 1 }}
            transition={{ duration: isClosing ? 0.12 : 0.15, ease: 'easeOut' }}
            className="creator-card h-full w-full"
            style={{ width: `${metrics.targetWidth}px`, height: `${metrics.targetHeight}px` }}
          >
            <CreatorCardFront
              headingId={headingId}
              interactive={isOpen}
              showRevealGlint={false}
              ultraShort={metrics.isUltraShort}
            />
          </motion.div>
        ) : (
          /* Outer Position Wrapper: continuous silky single-arc glide + zoom + untilt */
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
                      duration: 0.56,
                      delay: 0.04,
                      ease: [0.32, 0.72, 0, 1],
                    }
                  : {
                      duration: 0.78,
                      ease: [0.16, 1, 0.3, 1],
                    }
            }
          >
            {/* Inner 3D Flip Wrapper: rotateY ONLY (preserve-3d kept completely free of opacity/clip/filter) */}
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
                        duration: 0.44,
                        delay: 0.03,
                        ease: [0.32, 0.72, 0, 1],
                      }
                    : {
                        duration: 0.66,
                        delay: 0.08,
                        ease: [0.32, 0.72, 0, 1],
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

              {/* Front Face (180deg): Semantic HTML/CSS Collector's Edition Playing Card */}
              <div
                className="creator-card-face creator-card-front creator-card"
                style={{
                  width: `${metrics.targetWidth}px`,
                  height: `${metrics.targetHeight}px`,
                }}
              >
                <CreatorCardFront
                  headingId={headingId}
                  interactive={isOpen}
                  showRevealGlint={phase === 'opening'}
                  ultraShort={metrics.isUltraShort}
                />
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Optional subtle outside-tap return hint (hidden on short landscape per §4) */}
        {!metrics.isShortLandscape ? (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: isClosing ? 0 : 0.72 }}
            transition={{ duration: reducedMotion ? 0.12 : 0.24, delay: isClosing ? 0 : 0.42 }}
            className="pointer-events-none absolute inset-x-0 -bottom-[28px] select-none text-center text-[11px] font-medium tracking-wide text-[#B9C6B8]"
          >
            Tap outside to return
          </motion.span>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
