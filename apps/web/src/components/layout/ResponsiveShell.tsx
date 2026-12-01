import { useEffect, useRef, type ReactNode } from 'react';
import { useMeasuredBounds, type MeasuredBounds } from '../../platform/viewport';

export interface ArenaShellProps {
  topBar?: ReactNode;
  bottomBar?: ReactNode;
  children: ReactNode | ((bounds: MeasuredBounds) => ReactNode);
  className?: string;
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
    <div ref={containerRef} className={`arena-shell ${className}`} data-testid="arena-shell">
      {topBar ? (
        <header className="flex min-h-[44px] items-center justify-between gap-2 px-2 py-1">
          {topBar}
        </header>
      ) : (
        <div aria-hidden="true" />
      )}
      <main className="relative flex min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden px-1">
        {typeof children === 'function' ? children(bounds) : children}
      </main>
      {bottomBar ? (
        <footer className="flex min-w-0 items-end justify-between gap-2 px-2 pb-1">
          {bottomBar}
        </footer>
      ) : (
        <div aria-hidden="true" />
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
      className={`min-h-dvh w-full bg-arena-bg text-text-primary ${className}`}
      style={{
        paddingTop: 'max(16px, var(--safe-top))',
        paddingRight: 'max(16px, var(--safe-right))',
        paddingBottom: 'max(24px, var(--safe-bottom))',
        paddingLeft: 'max(16px, var(--safe-left))',
      }}
    >
      <div className={`mx-auto w-full ${maxWidthClass}`}>{children}</div>
    </div>
  );
}
