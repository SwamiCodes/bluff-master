import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUIT_PATHS } from '../features/cards';
import { useAppFlowStore } from '../stores/appFlowStore';

/**
 * Screen 01 — Splash / Loading (UI-UX.md §4.01, WIREFRAMES.md §3.01).
 * Cohesive Cinematic Emerald Luxury splash with zero artificial delay.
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
      className="relative flex min-h-dvh flex-col items-center justify-center gap-5 overflow-hidden bg-arena-bg px-6 text-center"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 55% at 50% 35%, rgba(36, 118, 79, 0.48) 0%, rgba(22, 75, 53, 0.2) 48%, rgba(11, 20, 18, 0) 80%)',
      }}
    >
      <div className="relative flex h-18 w-18 items-center justify-center rounded-2xl border border-gold/70 bg-gradient-to-b from-[#294336] to-[#101C17] shadow-[0_0_28px_rgba(214,183,123,0.28),0_14px_32px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,244,210,0.28)]">
        <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden="true">
          <path d={SUIT_PATHS.spades} fill="#EBD099" />
        </svg>
      </div>

      <div className="flex flex-col items-center">
        <span className="text-[11px] font-extrabold tracking-[0.28em] text-gold uppercase">
          Free Arena
        </span>
        <h1
          className="mt-1 bg-gradient-to-b from-[#FFF9E6] via-[#E9C98E] to-[#9F7536] bg-clip-text text-4xl font-black tracking-[0.14em] text-transparent uppercase"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Bluff
        </h1>
        <p className="mt-1.5 text-xs font-medium tracking-wide text-text-secondary">
          Preparing your table…
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Preparing game"
        className="h-1.5 w-48 overflow-hidden rounded-full border border-gold/25 bg-[#0A1310]"
      >
        <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#C29752] via-[#F2D9A2] to-[#C29752]" />
      </div>
    </div>
  );
}
