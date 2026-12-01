import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUIT_PATHS } from '../features/cards';
import { useAppFlowStore } from '../stores/appFlowStore';

/**
 * Screen 01 — Splash / Loading (UI-UX.md §4.01, WIREFRAMES.md §3.01).
 * Minimal branded shell preparation with zero artificial delay.
 */
export function SplashScreen() {
  const navigate = useNavigate();
  const completeSplash = useAppFlowStore((s) => s.completeSplash);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      completeSplash();
      void navigate('/home', { replace: true });
    });
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [completeSplash, navigate]);

  return (
    <div
      data-testid="splash-screen"
      className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[radial-gradient(circle_at_50%_40%,#143326_0%,var(--arena-bg)_72%)] px-6 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gold/60 bg-felt-base shadow-[var(--shadow-dialog)]">
        <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden="true">
          <path d={SUIT_PATHS.spades} fill="#D6B77B" />
        </svg>
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-[0.14em] text-text-primary uppercase">
          Free Arena
        </h1>
        <p className="mt-1 text-sm text-text-secondary">Preparing Bluff…</p>
      </div>
      <div
        role="progressbar"
        aria-label="Preparing game"
        className="h-1.5 w-44 overflow-hidden rounded-full bg-surface"
      >
        <div className="h-full w-2/3 animate-pulse rounded-full bg-gold" />
      </div>
    </div>
  );
}
