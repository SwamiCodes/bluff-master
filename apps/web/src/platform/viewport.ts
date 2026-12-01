import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

export interface MeasuredBounds {
  width: number;
  height: number;
  isLandscape: boolean;
}

function readWindowBounds(): MeasuredBounds {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720, isLandscape: true };
  }
  const width = Math.round(window.visualViewport?.width ?? window.innerWidth);
  const height = Math.round(window.visualViewport?.height ?? window.innerHeight);
  return {
    width,
    height,
    isLandscape: width >= height,
  };
}

/**
 * Measures the actual content box of a container via ResizeObserver,
 * falling back to visualViewport/window dimensions.
 * Avoids per-frame polling and only updates when rounded CSS pixels change.
 */
export function useMeasuredBounds(ref?: RefObject<HTMLElement | null>): MeasuredBounds {
  const [bounds, setBounds] = useState<MeasuredBounds>(() => readWindowBounds());

  useEffect(() => {
    const target = ref?.current;

    const commit = (width: number, height: number) => {
      const nextW = Math.round(width);
      const nextH = Math.round(height);
      setBounds((prev) => {
        if (prev.width === nextW && prev.height === nextH) {
          return prev;
        }
        return {
          width: nextW,
          height: nextH,
          isLandscape: nextW >= nextH,
        };
      });
    };

    if (target && typeof ResizeObserver !== 'undefined') {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        commit(rect.width, rect.height);
      }
      let rafId = 0;
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          commit(width, height);
        });
      });
      observer.observe(target);
      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    }

    const handleResize = () => {
      const next = readWindowBounds();
      commit(next.width, next.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, [ref]);

  return bounds;
}

export interface PlatformCapabilities {
  fullscreenSupported: boolean;
  orientationLockSupported: boolean;
  vibrationSupported: boolean;
  wakeLockSupported: boolean;
}

export function detectPlatformCapabilities(): PlatformCapabilities {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') {
    return {
      fullscreenSupported: false,
      orientationLockSupported: false,
      vibrationSupported: false,
      wakeLockSupported: false,
    };
  }
  const orientation = window.screen.orientation as
    | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
    | undefined;

  return {
    fullscreenSupported: document.fullscreenEnabled,
    orientationLockSupported: typeof orientation?.lock === 'function',
    vibrationSupported: typeof navigator.vibrate === 'function',
    wakeLockSupported: 'wakeLock' in navigator,
  };
}
