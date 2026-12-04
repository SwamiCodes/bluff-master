import { memo, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { SUIT_PATHS } from '../cards';
import { DEFAULT_COLLECTOR_CARD, type CollectorCardEntry } from './collectorDeck';
import { FounderEmblem } from './FounderEmblem';

// Module-level QR data-URL cache so directional switching never regenerates QRs (§11)
const qrDataUrlCache = new Map<string, string>();

export interface CreatorCardFrontProps {
  card?: CollectorCardEntry;
  headingId: string;
  /** True only when overlay state === 'open' so links stay inert/untabbable during OPENING & CLOSING */
  interactive: boolean;
  /** Triggers the subtle 540–800ms diagonal reveal foil reflection sweep */
  showRevealGlint: boolean;
  /** Ultra-compact height flag (e.g. 480x270) to drop optional ornament & edition footer */
  ultraShort?: boolean;
}

const ENGRAVE_PATTERN_URI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 18 18'%3E%3Cpath d='M9 0L18 9L9 18L0 9Z' fill='none' stroke='%23D6B77B' stroke-width='0.5' opacity='0.11'/%3E%3C/svg%3E")`;

const FOUNDER_FOIL_GRADIENT =
  'linear-gradient(135deg, #8C6939 0%, #F0D69E 24%, #D6B77B 48%, #B18D51 76%, #F0D69E 100%)';

/**
 * Authentic 5:7 Collector's Edition Playing Card Front.
 * - `tier === 'founder'` (Jatin · 01): Royal Emerald Founder Edition with Crowned Spade + Laurel Wreath,
 *   restrained inner corner filigree, richer champagne-gold hierarchy, FOUNDER'S EDITION header & FOUNDER SERIES · 01 footer.
 * - `tier === 'house'` (Cards 02–06): Classic Emerald House Series with single-suit medallion and scannable QR.
 * - Exact top/bottom alignment locks BLUFF MASTER and series footer cleanly to the mirrored corner rank indices.
 */
export const CreatorCardFront = memo(function CreatorCardFront({
  card = DEFAULT_COLLECTOR_CARD,
  headingId,
  interactive,
  showRevealGlint,
  ultraShort = false,
}: CreatorCardFrontProps) {
  const qrTargetUrl = card.footerAction.kind === 'qr' ? card.footerAction.url : null;
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(() =>
    qrTargetUrl ? (qrDataUrlCache.get(qrTargetUrl) ?? null) : null,
  );
  const isFounder = card.tier === 'founder';

  useEffect(() => {
    if (!qrTargetUrl) {
      setQrDataUrl(null);
      return;
    }
    const cached = qrDataUrlCache.get(qrTargetUrl);
    if (cached) {
      setQrDataUrl(cached);
      return;
    }
    let active = true;
    void QRCode.toDataURL(qrTargetUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1412', light: '#FFFDF3' },
    }).then((url) => {
      qrDataUrlCache.set(qrTargetUrl, url);
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [qrTargetUrl]);

  const suitPath = SUIT_PATHS[card.suit];
  const foilGradientId = `collectorSuitFoil-${card.id}`;

  const faceBackground = isFounder
    ? `${ENGRAVE_PATTERN_URI}, radial-gradient(circle at 50% 28%, #1E5B40 0%, #123D2A 42%, #0D2B1E 100%)`
    : `${ENGRAVE_PATTERN_URI}, radial-gradient(circle at 50% 34%, #205A40 0%, #102E22 72%, #0B2118 100%)`;

  return (
    <div
      data-testid="creator-card-front"
      data-collector-card={card.id}
      data-collector-tier={card.tier}
      onClick={(e) => {
        e.stopPropagation();
      }}
      style={{
        background: isFounder
          ? 'linear-gradient(135deg, #FFFDF3 0%, #F2E6C8 48%, #DFC896 100%)'
          : 'linear-gradient(135deg, #FFFDF3 0%, #E2D2AA 100%)',
        borderRadius: '4.7% / 3.35%',
        padding: '2.1%',
        boxShadow: isFounder
          ? '0 26px 60px rgba(0, 0, 0, 0.76), 0 0 0 1px rgba(240, 214, 158, 0.35), 0 6px 20px rgba(0, 0, 0, 0.45)'
          : '0 24px 56px rgba(0, 0, 0, 0.72), 0 6px 18px rgba(0, 0, 0, 0.45)',
      }}
      className="relative h-full w-full select-none overflow-hidden"
    >
      {/* Inner Royal Emerald Felt Face with Static Diamond Engraving */}
      <div
        style={{
          backgroundImage: faceBackground,
          borderRadius: '3.6% / 2.6%',
        }}
        className={`relative h-full w-full overflow-hidden border text-center ${
          isFounder ? 'border-[#C8A563]' : 'border-[#A98950]'
        }`}
      >
        {/* Double-line gold inner frame */}
        <div
          aria-hidden="true"
          style={{ borderRadius: '2.8% / 2%' }}
          className={`pointer-events-none absolute inset-[2.4%] border-[1.5px] ${
            isFounder ? 'border-[#D6B77B]/95' : 'border-[#D6B77B]/85'
          }`}
        />
        <div
          aria-hidden="true"
          style={{ borderRadius: '2.2% / 1.6%' }}
          className={`pointer-events-none absolute inset-[4%] border ${
            isFounder ? 'border-[#D6B77B]/42' : 'border-[#D6B77B]/30'
          }`}
        />

        {/* Mirrored Corner Index — Top-Left */}
        <div
          aria-hidden="true"
          style={{ fontFamily: 'var(--font-display)' }}
          className={`pointer-events-none absolute left-[6.4%] flex flex-col items-center leading-none text-[#F0D69E] ${
            ultraShort ? 'top-[5.8%]' : 'top-[6.6%]'
          }`}
        >
          <span style={{ fontSize: 'clamp(12px, 6.8cqi, 24px)' }} className="font-bold leading-none">
            {card.rank}
          </span>
          <svg
            viewBox="0 0 24 24"
            style={{ width: 'clamp(9px, 4.8cqi, 17px)', height: 'clamp(9px, 4.8cqi, 17px)' }}
            className="mt-[2px]"
          >
            <path d={suitPath} fill="#F0D69E" />
          </svg>
        </div>

        {/* Mirrored Corner Index — Bottom-Right (Rotated 180deg) */}
        <div
          aria-hidden="true"
          style={{ fontFamily: 'var(--font-display)' }}
          className={`pointer-events-none absolute right-[6.4%] flex rotate-180 flex-col items-center leading-none text-[#F0D69E] ${
            ultraShort ? 'bottom-[5.8%]' : 'bottom-[6.6%]'
          }`}
        >
          <span style={{ fontSize: 'clamp(12px, 6.8cqi, 24px)' }} className="font-bold leading-none">
            {card.rank}
          </span>
          <svg
            viewBox="0 0 24 24"
            style={{ width: 'clamp(9px, 4.8cqi, 17px)', height: 'clamp(9px, 4.8cqi, 17px)' }}
            className="mt-[2px]"
          >
            <path d={suitPath} fill="#F0D69E" />
          </svg>
        </div>

        {/* Main Content Column — exact top/bottom % matches top & bottom corner rank indices */}
        <div
          className={`absolute inset-x-[6%] z-10 flex flex-col items-center justify-between ${
            ultraShort ? 'top-[5.8%] bottom-[5.8%]' : 'top-[6.6%] bottom-[6.6%]'
          }`}
        >
          {/* 1. Top Wordmark, Edition Header & Diamond Rule */}
          <div className="flex w-full flex-col items-center">
            <span
              style={{ fontSize: 'clamp(7.5px, 3.3cqi, 11px)' }}
              className={`pl-[0.22em] leading-none tracking-[0.22em] uppercase ${
                isFounder ? 'font-bold text-[#F0D69E]' : 'font-semibold text-[#D6B77B]'
              }`}
            >
              BLUFF MASTER
            </span>
            <span
              style={{ fontSize: 'clamp(6.5px, 2.65cqi, 9.5px)' }}
              className={`mt-[1.8%] pl-[0.18em] font-semibold leading-none tracking-[0.18em] uppercase ${
                isFounder ? 'text-[#D6B77B]' : 'text-[#A9BCB0]'
              }`}
            >
              {card.editionLabel}
            </span>

            {/* Structured Diamond Divider (omitted in ultra-short viewports per §4) */}
            {!ultraShort ? (
              <div
                aria-hidden="true"
                className="mt-[3%] flex w-[54%] items-center justify-center gap-2"
              >
                <span
                  className={`h-[1px] flex-1 ${isFounder ? 'bg-[#D6B77B]/60' : 'bg-[#D6B77B]/45'}`}
                />
                <span
                  className={`rotate-45 ${
                    isFounder ? 'h-[6px] w-[6px] bg-[#F0D69E]' : 'h-[5.5px] w-[5.5px] bg-[#D6B77B]'
                  }`}
                />
                <span
                  className={`h-[1px] flex-1 ${isFounder ? 'bg-[#D6B77B]/60' : 'bg-[#D6B77B]/45'}`}
                />
              </div>
            ) : null}
          </div>

          {/* 2. Center Emblem: Crowned Spade Laurel (Founder) vs Single Suit Medallion (House Series) */}
          {isFounder ? (
            <FounderEmblem gradientId={foilGradientId} ultraShort={ultraShort} />
          ) : (
            <div
              aria-hidden="true"
              style={{
                width: ultraShort ? 'clamp(30px, 17cqi, 46px)' : 'clamp(44px, 23cqi, 78px)',
                height: ultraShort ? 'clamp(30px, 17cqi, 46px)' : 'clamp(44px, 23cqi, 78px)',
              }}
              className="relative flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#D6B77B] bg-[#0C2117] shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)]"
            >
              <span className="pointer-events-none absolute inset-[9%] rounded-full border border-dashed border-[#D6B77B]/65" />
              <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]">
                <defs>
                  <linearGradient id={foilGradientId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#8C6939" />
                    <stop offset="30%" stopColor="#F0D69E" />
                    <stop offset="58%" stopColor="#D6B77B" />
                    <stop offset="100%" stopColor="#F0D69E" />
                  </linearGradient>
                </defs>
                <path d={suitPath} fill={`url(#${foilGradientId})`} />
              </svg>
            </div>
          )}

          {/* 3. Identity Block */}
          <div className="flex w-full flex-col items-center">
            <h2
              id={headingId}
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: isFounder
                  ? ultraShort
                    ? 'clamp(19px, 10cqi, 25px)'
                    : 'clamp(24px, 11.8cqi, 40px)'
                  : ultraShort
                    ? 'clamp(18px, 9.5cqi, 24px)'
                    : 'clamp(22px, 10.6cqi, 36px)',
                backgroundImage: isFounder ? FOUNDER_FOIL_GRADIENT : 'var(--collector-foil)',
              }}
              className={`bg-clip-text font-bold leading-none text-transparent uppercase ${
                isFounder ? 'pl-[0.16em] tracking-[0.16em]' : 'pl-[0.14em] tracking-[0.14em]'
              }`}
            >
              {card.name}
            </h2>

            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(9.5px, 3.8cqi, 13px)',
              }}
              className={`mt-[2%] font-normal leading-tight ${
                isFounder ? 'text-[#E3E7D8]' : 'text-[#D9DCCB]'
              }`}
            >
              {card.handle}
            </div>

            <div
              style={{ fontSize: 'clamp(8.5px, 3.3cqi, 11.5px)' }}
              className={`mt-[2%] pl-[0.18em] font-bold leading-tight tracking-[0.18em] uppercase ${
                isFounder ? 'text-[#F0D69E]' : 'text-[#D6B77B]'
              }`}
            >
              {card.role}
            </div>
          </div>

          {/* 4. Hairline Rule + Tagline Inscription */}
          <div className="flex w-full flex-col items-center">
            <span
              aria-hidden="true"
              className={`block h-[1px] w-[56%] ${
                isFounder ? 'bg-[#D6B77B]/45' : 'bg-[#D6B77B]/35'
              }`}
            />

            <p
              style={{
                fontSize: ultraShort ? 'clamp(9px, 3.8cqi, 11px)' : 'clamp(10px, 4cqi, 13.5px)',
              }}
              className="mt-[2.8%] font-medium leading-[1.35] text-[#FFFDF3]"
            >
              {card.taglineLines[0]}
              <br />
              {card.taglineLines[1]}
            </p>
          </div>

          {/* 5. Footer Action: Brushed Gold + Deep Emerald Links (Founder) OR Scannable QR (House Series) */}
          {card.footerAction.kind === 'links' ? (
            <div
              className={`grid w-[76%] grid-cols-2 gap-[2.8cqi] ${
                interactive ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              {card.footerAction.links.map((link) => {
                const isGold = link.variant === 'gold';
                return (
                  <a
                    key={link.testId}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={interactive ? 0 : -1}
                    data-testid={link.testId}
                    style={{
                      fontSize: 'clamp(9.5px, 3.7cqi, 13px)',
                      minHeight: 'clamp(34px, 15cqi, 44px)',
                      ...(isGold && isFounder
                        ? {
                            backgroundImage:
                              'linear-gradient(135deg, #F0D69E 0%, #D6B77B 55%, #C19B58 100%)',
                          }
                        : undefined),
                    }}
                    className={
                      isGold
                        ? 'inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[6px] border border-[#F5E0B0] bg-[#D6B77B] px-1.5 font-semibold text-[#0B1412] shadow-[0_4px_12px_rgba(0,0,0,0.3)] transition-all hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF3] active:scale-[0.98]'
                        : 'inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[6px] border border-[#D6B77B] bg-[#0D2B1E] px-1.5 font-semibold text-[#F0D69E] shadow-[0_4px_12px_rgba(0,0,0,0.28)] transition-colors hover:border-[#F0D69E] hover:bg-[#143D2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E] active:scale-[0.98]'
                    }
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                );
              })}
            </div>
          ) : (
            <div
              data-testid="creator-card-qr"
              className={`flex flex-col items-center ${
                interactive ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <a
                href={card.footerAction.url}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={interactive ? 0 : -1}
                aria-label={`${card.footerAction.caption} — open Bluff Master`}
                style={{
                  width: ultraShort ? 'clamp(40px, 21cqi, 52px)' : 'clamp(56px, 23cqi, 82px)',
                  height: ultraShort ? 'clamp(40px, 21cqi, 52px)' : 'clamp(56px, 23cqi, 82px)',
                }}
                className="flex items-center justify-center rounded-[7px] border border-[#D6B77B] bg-[#FFFDF3] p-[1.5cqi] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D69E]"
              >
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${card.footerAction.url}`}
                    className="h-full w-full rounded-[3px] object-contain"
                  />
                ) : (
                  <span className="text-[8px] font-semibold text-[#0B1412]">QR</span>
                )}
              </a>
              <span
                style={{ fontSize: 'clamp(7.5px, 2.9cqi, 10.5px)' }}
                className="mt-[6px] font-medium leading-none tracking-[0.06em] text-[#D9DCCB]"
              >
                {card.footerAction.caption}
              </span>
            </div>
          )}

          {/* 6. Edition Footer (bottom-aligned with bottom-right corner rank; omitted on ultra-short) */}
          {!ultraShort ? (
            <div className="flex w-full flex-col items-center">
              <span
                aria-hidden="true"
                className={`block h-[1px] w-[42%] ${
                  isFounder ? 'bg-[#D6B77B]/45' : 'bg-[#D6B77B]/30'
                }`}
              />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(7px, 2.7cqi, 9.5px)',
                }}
                className={`mt-[2.4%] pl-[0.15em] font-medium leading-none tracking-[0.15em] uppercase ${
                  isFounder ? 'text-[#D6B77B]' : 'text-[#B6AE91]'
                }`}
              >
                {card.seriesLabel}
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
});
