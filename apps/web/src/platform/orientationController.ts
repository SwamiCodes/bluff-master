import { detectPlatformCapabilities } from './viewport';

export interface ArenaDisplayState {
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  orientationLockSupported: boolean;
  orientationLocked: boolean;
  wakeLockActive: boolean;
  lastError: string | null;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

interface OrientationWithLock {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
}

/**
 * Reusable fullscreen, landscape orientation, and wake-lock controller (RESPONSIVE.md §2).
 * - Invoked only from explicit user activation gestures.
 * - Feature-detects all browser APIs; handles rejections gracefully without trapping users.
 * - Tracks app-owned locks so exit only releases locks owned by the arena.
 */
export class ArenaOrientationController {
  private appOwnedFullscreen = false;
  private appOwnedOrientationLock = false;
  private wakeLockSentinel: WakeLockSentinelLike | null = null;
  private lastError: string | null = null;

  public getState(): ArenaDisplayState {
    const caps = detectPlatformCapabilities();
    return {
      isFullscreen: typeof document !== 'undefined' && Boolean(document.fullscreenElement),
      fullscreenSupported: caps.fullscreenSupported,
      orientationLockSupported: caps.orientationLockSupported,
      orientationLocked: this.appOwnedOrientationLock,
      wakeLockActive: this.wakeLockSentinel !== null,
      lastError: this.lastError,
    };
  }

  /**
   * Must be called directly inside a user click/tap handler.
   * Never throws; returns current display state with optional non-blocking error text.
   */
  public async enterImmersiveLandscape(target?: HTMLElement | null): Promise<ArenaDisplayState> {
    this.lastError = null;
    const caps = detectPlatformCapabilities();
    const element = target ?? (typeof document !== 'undefined' ? document.documentElement : null);

    if (caps.fullscreenSupported && element && !document.fullscreenElement) {
      try {
        await element.requestFullscreen();
        this.appOwnedFullscreen = true;
      } catch {
        this.lastError = 'Fullscreen not granted — continuing in browser mode.';
      }
    }

    if (caps.orientationLockSupported) {
      const orientation = window.screen.orientation as unknown as OrientationWithLock | undefined;
      if (orientation?.lock) {
        try {
          await orientation.lock('landscape');
          this.appOwnedOrientationLock = true;
        } catch {
          // Independent of fullscreen success (e.g. desktop or iOS Safari)
          if (!this.lastError) {
            this.lastError = 'Rotate your device to landscape for the best table view.';
          }
        }
      }
    }

    await this.requestWakeLock();
    return this.getState();
  }

  public async requestWakeLock(): Promise<void> {
    if (typeof navigator === 'undefined') return;
    const wakeLockApi = (navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
    if (!wakeLockApi || this.wakeLockSentinel) return;
    try {
      this.wakeLockSentinel = await wakeLockApi.request('screen');
    } catch {
      // Optional capability; silently ignore rejection
    }
  }

  /**
   * Releases ONLY app-owned fullscreen, orientation lock, and wake lock on real arena exit.
   */
  public async releaseOnExit(): Promise<void> {
    if (this.wakeLockSentinel) {
      try {
        await this.wakeLockSentinel.release();
      } catch {
        // Ignore already-released sentinel
      }
      this.wakeLockSentinel = null;
    }

    if (this.appOwnedOrientationLock && typeof window !== 'undefined') {
      const orientation = window.screen.orientation as unknown as OrientationWithLock | undefined;
      try {
        orientation?.unlock?.();
      } catch {
        // Ignore unsupported unlock
      }
      this.appOwnedOrientationLock = false;
    }

    if (this.appOwnedFullscreen && typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore if already exited
      }
    }
    this.appOwnedFullscreen = false;
    this.lastError = null;
  }
}
