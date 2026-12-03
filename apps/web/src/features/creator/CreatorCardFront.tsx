import { SUIT_PATHS } from '../cards';
import { CREATOR_LINKS } from './creatorLinks';

export interface CreatorCardFrontProps {
  headingId: string;
  /** True only when overlay state === 'open' so links stay inert/untabbable during OPENING & CLOSING */
  interactive: boolean;
  /** Triggers the subtle 540–800ms diagonal reveal foil reflection sweep */
  showRevealGlint: boolean;
  /** Ultra-compact height flag (e.g. 480x270) to drop optional ornament & edition footer */
  ultraShort?: boolean;
}

const ENGRAVE_PATTERN_URI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 18 18'%3E%3Cpath d='M9 0L18 9L9 18L0 9Z' fill='none' stroke='%23D6B77B' stroke-width='0.5' opacity='0.11'/%3E%3C/svg%3E")`;

/**
 * Authentic 5:7 Collector's Edition Creator Playing Card Front (easteregg.md §2, §3, §4, §10, SVG A).
 * - Built with semantic HTML/CSS and real native <a> links (never flattened SVG text).
 * - Container-query (cqi) fluid scaling guarantees crisp typography and zero internal scrolling
 *   from 320x568 portrait and 667x375 / 844x390 landscape up to 1440x900 desktop.
 */
export function CreatorCardFront({
  headingId,
  interactive,
  showRevealGlint,
  ultraShort = false,
}: CreatorCardFrontProps) {
  return (
    <div
      data-testid="creator-card-front"
      onClick={(e) => {
        e.stopPropagation();
      }}
      style={{
        background: 'linear-gradient(135deg, #FFFDF3 0%, #E2D2AA 100%)',
        borderRadius: '4.7% / 3.35%',
        padding: '2.1%',
        boxShadow: '0 24px 56px rgba(0, 0, 0, 0.72), 0 6px 18px rgba(0, 0, 0, 0.45)',
      }}
      className="relative h-full w-full select-none overflow-hidden"
    >
      {/* Inner Deep Emerald Felt Face with Static Diamond Engraving */}
      <div
        style={{
          backgroundImage: `${ENGRAVE_PATTERN_URI}, radial-gradient(circle at 50% 34%, #205A40 0%, #102E22 72%, #0B2118 100%)`,
          borderRadius: '3.6% / 2.6%',
        }}
        className="relative h-full w-full overflow-hidden border border-[#A98950] text-center"
      >
        {/* Double-line gold inner frame (SVG A reference) */}
        <div
          aria-hidden="true"
          style={{ borderRadius: '2.8% / 2%' }}
          className="pointer-events-none absolute inset-[2.4%] border-[1.5px] border-[#D6B77B]/85"
        />
        <div
          aria-hidden="true"
          style={{ borderRadius: '2.2% / 1.6%' }}
          className="pointer-events-none absolute inset-[4%] border border-[#D6B77B]/30"
        />

        {/* Mirrored Corner Index — Top-Left (J♠) */}
        <div
          aria-hidden="true"
          style={{ fontFamily: 'var(--font-display)' }}
          className={`pointer-events-none absolute left-[6.4%] flex flex-col items-center leading-none text-[#F0D69E] ${
            ultraShort ? 'top-[5.8%]' : 'top-[6.6%]'
          }`}
        >
          <span style={{ fontSize: 'clamp(12px, 6.8cqi, 24px)' }} className="font-bold leading-none">
            J
          </span>
          <svg
            viewBox="0 0 24 24"
            style={{ width: 'clamp(9px, 4.8cqi, 17px)', height: 'clamp(9px, 4.8cqi, 17px)' }}
            className="mt-[2px]"
          >
            <path d={SUIT_PATHS.spades} fill="#F0D69E" />
          </svg>
        </div>

        {/* Mirrored Corner Index — Bottom-Right (Rotated 180deg J♠) */}
        <div
          aria-hidden="true"
          style={{ fontFamily: 'var(--font-display)' }}
          className={`pointer-events-none absolute right-[6.4%] flex rotate-180 flex-col items-center leading-none text-[#F0D69E] ${
            ultraShort ? 'bottom-[5.8%]' : 'bottom-[6.6%]'
          }`}
        >
          <span style={{ fontSize: 'clamp(12px, 6.8cqi, 24px)' }} className="font-bold leading-none">
            J
          </span>
          <svg
            viewBox="0 0 24 24"
            style={{ width: 'clamp(9px, 4.8cqi, 17px)', height: 'clamp(9px, 4.8cqi, 17px)' }}
            className="mt-[2px]"
          >
            <path d={SUIT_PATHS.spades} fill="#F0D69E" />
          </svg>
        </div>

        {/* Main Content Column — exact top/bottom % matches top & bottom J corner indices */}
        <div
          className={`absolute inset-x-[6%] z-10 flex flex-col items-center justify-between ${
            ultraShort ? 'top-[5.8%] bottom-[5.8%]' : 'top-[6.6%] bottom-[6.6%]'
          }`}
        >
          {/* 1. Top Wordmark, Edition Header & Diamond Rule (top-aligned with J) */}
          <div className="flex w-full flex-col items-center">
            <span
              style={{ fontSize: 'clamp(7.5px, 3.3cqi, 11px)' }}
              className="pl-[0.22em] font-semibold leading-none tracking-[0.22em] text-[#D6B77B] uppercase"
            >
              BLUFF MASTER
            </span>
            <span
              style={{ fontSize: 'clamp(6.5px, 2.65cqi, 9.5px)' }}
              className="mt-[1.8%] pl-[0.16em] font-semibold leading-none tracking-[0.16em] text-[#B9C6B8] uppercase"
            >
              COLLECTOR&apos;S EDITION
            </span>

            {/* Subtle Diamond Divider (omitted in ultra-short viewports per §4) */}
            {!ultraShort ? (
              <div
                aria-hidden="true"
                className="mt-[3.2%] flex w-[54%] items-center justify-center gap-2"
              >
                <span className="h-[1px] flex-1 bg-[#D6B77B]/45" />
                <span className="h-[5.5px] w-[5.5px] rotate-45 bg-[#D6B77B]" />
                <span className="h-[1px] flex-1 bg-[#D6B77B]/45" />
              </div>
            ) : null}
          </div>

          {/* 2. Center Metallic Spade Medallion */}
          <div
            aria-hidden="true"
            style={{
              width: ultraShort ? 'clamp(34px, 19cqi, 50px)' : 'clamp(50px, 26cqi, 88px)',
              height: ultraShort ? 'clamp(34px, 19cqi, 50px)' : 'clamp(50px, 26cqi, 88px)',
            }}
            className="relative flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#D6B77B] bg-[#0C2117] shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)]"
          >
            <span className="pointer-events-none absolute inset-[9%] rounded-full border border-dashed border-[#D6B77B]/65" />
            <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]">
              <defs>
                <linearGradient id="collectorSpadeFoil" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8C6939" />
                  <stop offset="30%" stopColor="#F0D69E" />
                  <stop offset="58%" stopColor="#D6B77B" />
                  <stop offset="100%" stopColor="#F0D69E" />
                </linearGradient>
              </defs>
              <path d={SUIT_PATHS.spades} fill="url(#collectorSpadeFoil)" />
            </svg>
          </div>

          {/* 3. Creator Identity Block */}
          <div className="flex w-full flex-col items-center">
            {/* Foil Name: JATIN */}
            <h2
              id={headingId}
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: ultraShort ? 'clamp(19px, 10cqi, 24px)' : 'clamp(24px, 11.4cqi, 38px)',
                backgroundImage: 'var(--collector-foil)',
              }}
              className="bg-clip-text pl-[0.12em] font-bold leading-none tracking-[0.12em] text-transparent uppercase"
            >
              JATIN
            </h2>

            {/* Handle: @SwamiCodes */}
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(9.5px, 3.9cqi, 13px)',
              }}
              className="mt-[2.2%] font-normal leading-tight text-[#D9DCCB]"
            >
              {CREATOR_LINKS.handle}
            </div>

            {/* Role: THE HOUSE DEALER */}
            <div
              style={{ fontSize: 'clamp(8.5px, 3.4cqi, 11.5px)' }}
              className="mt-[2.2%] pl-[0.18em] font-bold leading-tight tracking-[0.18em] text-[#D6B77B] uppercase"
            >
              THE HOUSE DEALER
            </div>
          </div>

          {/* 4. Hairline Rule + Tagline Inscription */}
          <div className="flex w-full flex-col items-center">
            <span aria-hidden="true" className="block h-[1px] w-[56%] bg-[#D6B77B]/35" />

            <p
              style={{
                fontSize: ultraShort ? 'clamp(9.5px, 4cqi, 11px)' : 'clamp(10.5px, 4.15cqi, 13.5px)',
              }}
              className="mt-[3.4%] font-medium leading-[1.38] text-[#FFFDF3]"
            >
              At This Table,
              <br />
              Bluffing Is Legal.
            </p>
          </div>

          {/* 5. Side-by-Side Action Links */}
          <div
            className={`grid w-[76%] grid-cols-2 gap-[2.8cqi] ${
              interactive ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <a
              href={CREATOR_LINKS.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={interactive ? 0 : -1}
              data-testid="creator-link-portfolio"
              style={{ fontSize: 'clamp(9.5px, 3.7cqi, 13px)' }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap rounded-[6px] border border-[#F0D69E] bg-[#D6B77B] px-1.5 font-semibold text-[#0B1412] transition-colors hover:bg-[#E5C58B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF3] active:scale-[0.98]"
            >
              <span>Portfolio</span>
              <span aria-hidden="true">↗</span>
            </a>

            <a
              href={CREATOR_LINKS.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={interactive ? 0 : -1}
              data-testid="creator-link-github"
              style={{ fontSize: 'clamp(9.5px, 3.7cqi, 13px)' }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap rounded-[6px] border border-[#D6B77B] bg-[#102B1F] px-1.5 font-semibold text-[#F0D69E] transition-colors hover:border-[#F0D69E] hover:bg-[#163B2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-[0.98]"
            >
              <span>GitHub</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          {/* 6. Edition Footer (bottom-aligned with bottom-right J; omitted on ultra-short layouts per §4) */}
          {!ultraShort ? (
            <div className="flex w-full flex-col items-center">
              <span aria-hidden="true" className="block h-[1px] w-[40%] bg-[#D6B77B]/30" />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(7px, 2.7cqi, 9.5px)',
                }}
                className="mt-[2.4%] pl-[0.14em] leading-none tracking-[0.14em] text-[#B6AE91] uppercase"
              >
                CREATOR SERIES · 01
              </span>
            </div>
          ) : null}
        </div>

        {/* Separate Decorative Reveal Foil Reflection Layer (540–800ms, GPU transform/opacity only) */}
        {showRevealGlint ? (
          <span
            aria-hidden="true"
            className="reveal-foil-active pointer-events-none absolute -inset-y-8 left-0 z-20 w-[44%] bg-gradient-to-r from-transparent via-[#F0D69E]/80 to-transparent"
          />
        ) : null}
      </div>
    </div>
  );
}
