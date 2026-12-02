import { useEffect, useRef, type ReactNode } from 'react';
import { SUIT_PATHS } from '../../features/cards';
import { useMeasuredBounds, type MeasuredBounds } from '../../platform/viewport';

export interface ArenaShellProps {
  topBar?: ReactNode;
  bottomBar?: ReactNode;
  children: ReactNode | ((bounds: MeasuredBounds) => ReactNode);
  className?: string;
}

/**
 * Shared Cinematic Emerald Luxury room backdrop used across Home, Setup, Lobby,
 * and behind the oval table inside the live Gameplay Arena.
 */
function LuxuryBackdrop({ patternId }: { patternId: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 64% 58% at 58% 12%, rgba(38, 122, 82, 0.54) 0%, rgba(22, 75, 53, 0.24) 44%, rgba(11, 20, 18, 0) 78%), radial-gradient(ellipse 46% 38% at 20% 80%, rgba(214, 183, 123, 0.09) 0%, rgba(11, 20, 18, 0) 70%), radial-gradient(ellipse 40% 34% at 78% 55%, rgba(229, 197, 139, 0.07) 0%, rgba(11, 20, 18, 0) 72%)',
      }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.045]">
        <defs>
          <pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 12L12 0M-3 3L3 -3M9 15L15 9" stroke="#E5C58B" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <svg
        viewBox="0 0 24 24"
        className="absolute -left-5 top-16 h-32 w-32 text-gold opacity-[0.04]"
      >
        <path d={SUIT_PATHS.spades} fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute -right-5 top-16 h-32 w-32 text-gold opacity-[0.04]"
      >
        <path d={SUIT_PATHS.hearts} fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute bottom-4 left-4 h-24 w-24 text-gold opacity-[0.035]"
      >
        <path d={SUIT_PATHS.diamonds} fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute bottom-4 right-4 h-24 w-24 text-gold opacity-[0.035]"
      >
        <path d={SUIT_PATHS.clubs} fill="currentColor" />
      </svg>
    </div>
  );
}

/**
 * Landscape-first gameplay viewport shell (RESPONSIVE.md §3).
 * Uses 100dvh with 100vh fallback, safe-area insets, no document scroll while mounted,
 * and ResizeObserver-based container measurement.
 */
export function ArenaShell({ topBar, bottomBar, children, className = '' }: ArenaShellProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bounds = useMeasuredBounds(containerRef);

  useEffect(() => {
    document.body.classList.add('arena-scroll-locked');
    return () => {
      document.body.classList.remove('arena-scroll-locked');
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`arena-shell relative ${className}`}
      data-testid="arena-shell"
    >
      <LuxuryBackdrop patternId="arena-felt-weave" />
      {topBar ? (
        <header className="relative z-10 flex min-h-[44px] items-center justify-between gap-2 px-2 py-1">
          {topBar}
        </header>
      ) : (
        <div aria-hidden="true" className="relative z-10" />
      )}
      <main className="relative z-10 flex min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden px-1">
        {typeof children === 'function' ? children(bounds) : children}
      </main>
      {bottomBar ? (
        <footer className="relative z-10 flex min-w-0 items-end justify-between gap-2 px-2 pb-1">
          {bottomBar}
        </footer>
      ) : (
        <div aria-hidden="true" className="relative z-10" />
      )}
    </div>
  );
}

export interface PortraitShellProps {
  children: ReactNode;
  maxWidthClass?: string;
  className?: string;
}

/**
 * Portrait-friendly shell for Home, Setup, Lobby, and M0 Workbench.
 * Uses fluid width with centered bounded container and normal vertical scroll.
 */
export function PortraitShell({
  children,
  maxWidthClass = 'max-w-4xl',
  className = '',
}: PortraitShellProps) {
  return (
    <div
      className={`relative min-h-dvh w-full overflow-x-hidden bg-arena-bg text-text-primary ${className}`}
      style={{
        paddingTop: 'max(16px, var(--safe-top))',
        paddingRight: 'max(16px, var(--safe-right))',
        paddingBottom: 'max(24px, var(--safe-bottom))',
        paddingLeft: 'max(16px, var(--safe-left))',
      }}
    >
      <LuxuryBackdrop patternId="shell-felt-weave" />
      <div className={`relative z-10 mx-auto w-full ${maxWidthClass}`}>{children}</div>
    </div>
  );
}
