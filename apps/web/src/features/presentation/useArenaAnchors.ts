import { useCallback, useEffect, useRef, type RefObject } from 'react';

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArenaAnchorSnapshot {
  arenaWidth: number;
  arenaHeight: number;
  centerPile: Point2D;
  localHand: Point2D;
  seats: Record<string, Point2D>;
}

/**
 * Measures real DOM anchor positions relative to the GameArena container.
 * Never relies on hardcoded screen coordinates; re-measures cleanly on resize or orientation change.
 */
export function useArenaAnchors(
  arenaRef: RefObject<HTMLDivElement | null>,
  onLayoutInvalidated?: () => void,
) {
  const invalidateRef = useRef(onLayoutInvalidated);
  invalidateRef.current = onLayoutInvalidated;

  const measureAnchors = useCallback((): ArenaAnchorSnapshot => {
    const container = arenaRef.current;
    if (!container) {
      return {
        arenaWidth: 640,
        arenaHeight: 360,
        centerPile: { x: 320, y: 150 },
        localHand: { x: 320, y: 310 },
        seats: {},
      };
    }

    const arenaRect = container.getBoundingClientRect();
    const toLocalCenter = (el: Element | null, fallback: Point2D): Point2D => {
      if (!el) return fallback;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return fallback;
      return {
        x: r.left - arenaRect.left + r.width / 2,
        y: r.top - arenaRect.top + r.height / 2,
      };
    };

    const defaultCenter: Point2D = {
      x: arenaRect.width / 2,
      y: arenaRect.height * 0.42,
    };
    const defaultHand: Point2D = {
      x: arenaRect.width / 2,
      y: arenaRect.height * 0.84,
    };

    const centerPileEl =
      container.querySelector('[data-testid="center-pile-stack"]') ??
      container.querySelector('[data-testid="center-pile"]');
    const fanHandEl = container.querySelector('[data-testid="fan-hand"]');
    const seatEls = container.querySelectorAll<HTMLElement>('[data-testid^="player-seat-"]');

    const seats: Record<string, Point2D> = {};
    seatEls.forEach((el) => {
      const testId = el.getAttribute('data-testid') ?? '';
      const seatId = testId.replace('player-seat-', '');
      if (seatId) {
        seats[seatId] = toLocalCenter(el, defaultCenter);
      }
    });

    return {
      arenaWidth: arenaRect.width || 640,
      arenaHeight: arenaRect.height || 360,
      centerPile: toLocalCenter(centerPileEl, defaultCenter),
      localHand: toLocalCenter(fanHandEl, defaultHand),
      seats,
    };
  }, [arenaRef]);

  const measureCardRects = useCallback(
    (cardIds: readonly string[]): Rect2D[] => {
      const container = arenaRef.current;
      if (!container) return [];
      const arenaRect = container.getBoundingClientRect();
      const fanCenter = measureAnchors().localHand;

      return cardIds.map((id, idx) => {
        const escaped =
          typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
            ? CSS.escape(id)
            : id.replace(/"/g, '\\"');
        const el = container.querySelector(`[data-card-id="${escaped}"]`);
        if (el) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            return {
              x: r.left - arenaRect.left,
              y: r.top - arenaRect.top,
              width: r.width,
              height: r.height,
            };
          }
        }
        return {
          x: fanCenter.x - 24 + (idx - (cardIds.length - 1) / 2) * 14,
          y: fanCenter.y - 34,
          width: 48,
          height: 67,
        };
      });
    },
    [arenaRef, measureAnchors],
  );

  // Cancel/rebase transient motion on resize or orientation change
  useEffect(() => {
    const container = arenaRef.current;
    if (!container) return;

    let lastW = Math.round(container.clientWidth);
    let lastH = Math.round(container.clientHeight);

    const handleResize = () => {
      const w = Math.round(container.clientWidth);
      const h = Math.round(container.clientHeight);
      if (Math.abs(w - lastW) > 4 || Math.abs(h - lastH) > 4) {
        lastW = w;
        lastH = h;
        invalidateRef.current?.();
      }
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(container);
    }

    window.addEventListener('orientationchange', handleResize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [arenaRef]);

  return { measureAnchors, measureCardRects };
}
