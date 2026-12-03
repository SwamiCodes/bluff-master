import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CardBack } from '../cards';
import { audioService } from './audioService';
import { MOTION_BOUNDS, MOTION_EASING } from './motionTokens';
import type { TransientEffect } from './animationCoordinator';

export interface MotionLayerProps {
  effects: readonly TransientEffect[];
  reducedMotion: boolean;
}

const VICTORY_PARTICLES = Array.from({ length: MOTION_BOUNDS.maxVictoryParticles }, (_, i) => {
  const angle = (i / MOTION_BOUNDS.maxVictoryParticles) * Math.PI * 2;
  const radius = 58 + (i % 3) * 26;
  return {
    id: i,
    dx: Math.round(Math.cos(angle) * radius),
    dy: Math.round(Math.sin(angle) * radius * 0.72) - 18,
    rotate: (i % 2 === 0 ? 1 : -1) * (35 + i * 14),
    size: i % 3 === 0 ? 7 : 5,
    isGold: i % 2 === 0,
  };
});

/**
 * Bounded transient motion layer (ANIMATIONS.md §2 & §12).
 * Mounted above table/seats/hand and below interactive controls/dialogs (`pointer-events-none`).
 * Uses GPU-accelerated transform and opacity only; zero per-frame React state updates.
 */
export function MotionLayer({ effects, reducedMotion }: MotionLayerProps) {
  return (
    <div
      data-testid="arena-motion-layer"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      <AnimatePresence>
        {effects.map((effect) => {
          switch (effect.kind) {
            case 'countdown':
              return (
                <CountdownVisual
                  key={effect.id}
                  step={effect.step}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'shuffle':
              return (
                <DeckShuffleVisual
                  key={effect.id}
                  center={effect.center}
                  deckCount={effect.deckCount}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'deal':
              return (
                <DealDistributionVisual
                  key={effect.id}
                  center={effect.center}
                  targets={effect.targets}
                  deckCount={effect.deckCount}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'card_play':
              return (
                <CardPlayTravelVisual
                  key={effect.id}
                  fromPoints={effect.fromPoints}
                  toPoint={effect.toPoint}
                  cardWidth={effect.cardWidth}
                  isLocal={effect.isLocal}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'pass_badge':
              return (
                <PassBadgeVisual
                  key={effect.id}
                  actorName={effect.actorName}
                  isLocal={effect.isLocal}
                  point={effect.point}
                  isAuto={effect.isAuto}
                  durationMs={effect.durationMs}
                />
              );

            case 'table_announcement':
              return (
                <TableAnnouncementVisual
                  key={effect.id}
                  headline={effect.headline}
                  subtext={effect.subtext}
                  tone={effect.tone}
                  center={effect.center}
                  reducedMotion={reducedMotion}
                />
              );

            case 'pile_collection':
              return (
                <PileCollectionVisual
                  key={effect.id}
                  fromPoint={effect.fromPoint}
                  toPoint={effect.toPoint}
                  pileCount={effect.pileCount}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'pile_discard':
              return (
                <PileDiscardVisual
                  key={effect.id}
                  fromPoint={effect.fromPoint}
                  pileCount={effect.pileCount}
                  durationMs={effect.durationMs}
                  reducedMotion={reducedMotion}
                />
              );

            case 'bluff_called':
              return (
                <motion.div
                  key={effect.id}
                  data-testid="motion-bluff-called"
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: MOTION_EASING.easeOut }}
                  style={{ left: `${effect.center.x}px`, top: `${effect.center.y}px` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center rounded-[var(--radius-panel)] border border-[#F08373]/80 bg-[#0B2117]/95 px-4 py-1.5 text-center shadow-[0_6px_24px_rgba(0,0,0,0.6)]"
                >
                  <span
                    style={{ fontFamily: 'var(--font-hud)' }}
                    className="text-sm font-extrabold leading-none tracking-[0.14em] text-[#F08373] uppercase"
                  >
                    BLUFF CALLED!
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-[#FFF8E7] whitespace-nowrap">
                    {effect.challengerName} challenges {effect.claimantName}
                  </span>
                </motion.div>
              );

            case 'new_round':
              return (
                <motion.div
                  key={effect.id}
                  data-testid="motion-new-round"
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: MOTION_EASING.easeOut }}
                  style={{ left: `${effect.center.x}px`, top: `${effect.center.y}px` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center rounded-[var(--radius-panel)] border border-[#D6B77B]/80 bg-[#0B2117]/95 px-4 py-1.5 text-center shadow-[0_6px_22px_rgba(0,0,0,0.58)]"
                >
                  <span
                    style={{ fontFamily: 'var(--font-hud)' }}
                    className="text-sm font-extrabold leading-none tracking-[0.16em] text-[#D6B77B] uppercase"
                  >
                    NEW ROUND
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold text-[#FFF8E7] whitespace-nowrap">
                    {effect.isLocalOpener ? 'YOUR TURN' : `${effect.openerName} starts`}
                  </span>
                </motion.div>
              );

            case 'victory_burst':
              return reducedMotion ? null : (
                <VictoryBurstVisual
                  key={effect.id}
                  center={effect.center}
                  durationMs={effect.durationMs}
                />
              );

            case 'challenge_focus':
            default:
              return null;
          }
        })}
      </AnimatePresence>
    </div>
  );
}

function CountdownVisual({
  step,
  durationMs,
  reducedMotion,
}: {
  step: 3 | 2 | 1;
  durationMs: number;
  reducedMotion: boolean;
}) {
  useEffect(() => {
    audioService.play('button', `countdown-${step}-${Date.now()}`);
  }, [step]);

  return (
    <motion.div
      data-testid="motion-countdown"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.12 }}
      transition={{ duration: Math.min(0.28, durationMs / 1000), ease: MOTION_EASING.easeOut }}
      className="absolute inset-0 flex items-center justify-center"
    >
      <div className="relative flex flex-col items-center gap-1 overflow-hidden rounded-[var(--radius-dialog)] border border-gold/75 bg-gradient-to-b from-[#172D23]/95 to-[#0D1A15]/95 px-9 py-5 text-center shadow-[0_0_32px_rgba(214,183,123,0.32),0_20px_48px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#FFF4D1] to-transparent opacity-85"
        />
        <span className="text-[10px] font-extrabold tracking-[0.26em] text-gold-highlight uppercase">
          Get Ready
        </span>
        <span
          className="bg-gradient-to-b from-[#FFF8E2] via-[#E8C88C] to-[#A67B3A] bg-clip-text text-6xl font-black leading-none text-transparent tabular-nums"
          style={{
            fontFamily: 'var(--font-display)',
            filter: 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.7))',
          }}
        >
          {step}
        </span>
      </div>
    </motion.div>
  );
}

function DeckShuffleVisual({
  center,
  deckCount,
  durationMs,
  reducedMotion,
}: {
  center: { x: number; y: number };
  deckCount: 1 | 2;
  durationMs: number;
  reducedMotion: boolean;
}) {
  useEffect(() => {
    audioService.play('shuffle');
  }, []);

  const proxyCount = MOTION_BOUNDS.shuffleProxies;
  const durSec = Math.max(0.12, durationMs / 1000);
  const cardWidth = 44;

  return (
    <div
      data-testid="motion-shuffle"
      style={{ left: `${center.x}px`, top: `${center.y}px` }}
      className="absolute -translate-x-1/2 -translate-y-1/2"
    >
      <div className="relative flex items-center justify-center">
        {Array.from({ length: proxyCount }, (_, idx) => {
          const isLeft = idx % 2 === 0;
          const splitX = reducedMotion ? 0 : isLeft ? -34 - (idx % 3) * 3 : 34 + (idx % 3) * 3;
          const tilt = reducedMotion ? 0 : isLeft ? -9 : 9;
          const stackY = -idx * 0.8;

          return (
            <motion.div
              key={idx}
              style={{ position: 'absolute', zIndex: idx + 1 }}
              initial={{ x: 0, y: stackY, rotate: 0, opacity: 0.95 }}
              animate={
                reducedMotion
                  ? { opacity: [0.6, 1, 1] }
                  : {
                      x: [0, splitX, splitX * 0.25, 0],
                      y: [stackY, stackY - 4, stackY - 8 + (idx % 2) * 3, stackY],
                      rotate: [0, tilt, tilt * -0.25, 0],
                      opacity: [0.95, 1, 1, 1],
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: durSec,
                delay: reducedMotion ? 0 : idx * 0.016,
                ease: MOTION_EASING.easeInOut,
              }}
            >
              <CardBack width={cardWidth} label="" />
            </motion.div>
          );
        })}
      </div>
      <div className="mt-16 rounded-full border border-gold/50 bg-arena-bg/85 px-3 py-0.5 text-center text-[11px] font-semibold text-gold whitespace-nowrap">
        Shuffling {deckCount * 52} cards…
      </div>
    </div>
  );
}

function DealDistributionVisual({
  center,
  targets,
  deckCount,
  durationMs,
  reducedMotion,
}: {
  center: { x: number; y: number };
  targets: readonly { seatId: string; isLocal: boolean; point: { x: number; y: number } }[];
  deckCount: 1 | 2;
  durationMs: number;
  reducedMotion: boolean;
}) {
  // Bound total animated proxies to <= 12 even for 8 players / 104 cards
  const waveCount = Math.min(
    MOTION_BOUNDS.maxDealWaves,
    Math.max(1, Math.floor(MOTION_BOUNDS.maxDealProxiesPerWave / Math.max(1, targets.length))),
  );
  const proxies: {
    key: string;
    to: { x: number; y: number };
    delaySec: number;
    arcY: number;
    endRot: number;
  }[] = [];

  const totalProxies = Math.min(MOTION_BOUNDS.maxDealProxiesPerWave, waveCount * targets.length);
  const travelSec = reducedMotion ? 0.11 : 0.28;
  const maxStaggerSpan = Math.max(0.05, durationMs / 1000 - travelSec);

  for (let i = 0; i < totalProxies; i += 1) {
    const target = targets[i % targets.length];
    if (!target) continue;
    const progress = totalProxies <= 1 ? 0 : i / (totalProxies - 1);
    proxies.push({
      key: `${target.seatId}-${i}`,
      to: target.point,
      delaySec: reducedMotion ? 0 : progress * maxStaggerSpan,
      arcY: target.isLocal ? -22 : -14,
      endRot: ((i % 5) - 2) * 5,
    });
  }

  // Schedule rate-limited soft dealing sounds matching waves
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const tickCount = reducedMotion ? 1 : Math.min(6, proxies.length);
    for (let i = 0; i < tickCount; i += 1) {
      const delayMs = Math.round((i / Math.max(1, tickCount)) * Math.max(80, durationMs * 0.72));
      timers.push(
        setTimeout(() => {
          audioService.play('deal');
        }, delayMs),
      );
    }
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [durationMs, proxies.length, reducedMotion]);

  return (
    <div data-testid="motion-deal" className="absolute inset-0">
      {/* Center source deck proxy */}
      <div
        style={{ left: `${center.x}px`, top: `${center.y}px` }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <CardBack width={40} label="" />
        <div className="mt-1.5 rounded-full border border-gold/50 bg-arena-bg/85 px-2.5 py-0.5 text-center text-[10px] font-semibold text-gold whitespace-nowrap">
          Dealing {deckCount * 52} cards…
        </div>
      </div>

      {proxies.map((proxy) => {
        const dx = proxy.to.x - center.x;
        const dy = proxy.to.y - center.y;
        return (
          <motion.div
            key={proxy.key}
            style={{
              position: 'absolute',
              left: `${center.x - 19}px`,
              top: `${center.y - 27}px`,
            }}
            initial={{ x: 0, y: 0, rotate: 0, scale: 0.92, opacity: 0 }}
            animate={
              reducedMotion
                ? { x: dx, y: dy, opacity: [0, 1, 0] }
                : {
                    x: [0, dx * 0.55, dx],
                    y: [0, dy * 0.45 + proxy.arcY, dy],
                    rotate: [0, proxy.endRot * 0.5, proxy.endRot],
                    scale: [0.92, 1.0, 0.86],
                    opacity: [0, 1, 0.92, 0],
                  }
            }
            transition={{
              duration: travelSec,
              delay: proxy.delaySec,
              ease: MOTION_EASING.easeOut,
            }}
          >
            <CardBack width={38} label="" />
          </motion.div>
        );
      })}
    </div>
  );
}

function CardPlayTravelVisual({
  fromPoints,
  toPoint,
  cardWidth,
  isLocal,
  durationMs,
  reducedMotion,
}: {
  fromPoints: readonly { x: number; y: number }[];
  toPoint: { x: number; y: number };
  cardWidth: number;
  isLocal: boolean;
  durationMs: number;
  reducedMotion: boolean;
}) {
  useEffect(() => {
    audioService.play('slide');
    const landTimer = setTimeout(
      () => {
        audioService.play('land');
      },
      Math.max(40, Math.round(durationMs * 0.72)),
    );
    if (isLocal) {
      audioService.vibrate('play');
    }
    return () => {
      clearTimeout(landTimer);
    };
  }, [durationMs, isLocal]);

  const durSec = Math.max(0.11, durationMs / 1000);
  const proxyWidth = Math.min(48, Math.max(34, Math.round(cardWidth * 0.72)));
  const proxyHeight = Math.round((proxyWidth * 7) / 5);

  return (
    <div data-testid="motion-card-play" className="absolute inset-0">
      {fromPoints.map((pt, idx) => {
        const spreadX = (idx - (fromPoints.length - 1) / 2) * 5;
        const spreadRot = (idx - (fromPoints.length - 1) / 2) * 6;
        const dx = toPoint.x + spreadX - pt.x;
        const dy = toPoint.y - pt.y;

        return (
          <motion.div
            key={idx}
            style={{
              position: 'absolute',
              left: `${pt.x - proxyWidth / 2}px`,
              top: `${pt.y - proxyHeight / 2}px`,
            }}
            initial={{ x: 0, y: 0, rotate: 0, scaleX: 1, opacity: 0.96 }}
            animate={
              reducedMotion
                ? { x: dx, y: dy, opacity: [0.9, 0] }
                : {
                    x: [0, dx * 0.55, dx],
                    y: [0, dy * 0.48 - 14, dy],
                    rotate: [0, spreadRot * 0.5, spreadRot],
                    scaleX: isLocal ? [1, 0.15, 1] : [1, 1, 1],
                    scale: [1.02, 0.96, 0.9],
                    opacity: [0.98, 1, 0.95],
                  }
            }
            exit={{ opacity: 0 }}
            transition={{
              duration: durSec,
              delay: reducedMotion ? 0 : idx * 0.022,
              ease: MOTION_EASING.easeInOut,
            }}
          >
            <CardBack width={proxyWidth} label="" />
          </motion.div>
        );
      })}
    </div>
  );
}

function PassBadgeVisual({
  actorName,
  isLocal,
  point,
  isAuto,
  durationMs,
}: {
  actorName: string;
  isLocal?: boolean;
  point: { x: number; y: number };
  isAuto?: boolean;
  durationMs: number;
}) {
  useEffect(() => {
    audioService.play('pass');
  }, []);

  const label = isAuto
    ? isLocal
      ? 'AUTO-PASS'
      : `${actorName} · AUTO-PASS`
    : isLocal
      ? 'YOU PASSED'
      : `${actorName} PASSED`;

  return (
    <motion.div
      data-testid="motion-pass-badge"
      style={{ left: `${point.x}px`, top: `${point.y}px`, fontFamily: 'var(--font-hud)' }}
      initial={{ opacity: 0, y: 8, scale: 0.9 }}
      animate={{ opacity: 1, y: -14, scale: 1 }}
      exit={{ opacity: 0, y: -22 }}
      transition={{ duration: Math.min(0.2, durationMs / 1000), ease: MOTION_EASING.easeOut }}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E5A84B]/80 bg-[#0B2117]/96 px-3 py-0.5 text-xs font-extrabold tracking-[0.1em] text-[#F2D399] uppercase shadow-[0_4px_16px_rgba(0,0,0,0.55)] whitespace-nowrap"
    >
      {label}
    </motion.div>
  );
}

const ANNOUNCEMENT_TONE_STYLES = {
  gold: 'border-[#D6B77B]/80 text-[#D6B77B]',
  pass: 'border-[#E5A84B]/80 text-[#F2D399]',
  warning: 'border-[#E5A84B]/85 text-[#E5A84B]',
  danger: 'border-[#F08373]/85 text-[#F08373]',
  info: 'border-[#365440] text-[#FFF8E7]',
} as const;

function TableAnnouncementVisual({
  headline,
  subtext,
  tone,
  center,
  reducedMotion,
}: {
  headline: string;
  subtext?: string;
  tone: 'gold' | 'pass' | 'warning' | 'danger' | 'info';
  center: { x: number; y: number };
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      data-testid="motion-table-announcement"
      style={{ left: `${center.x}px`, top: `${center.y}px` }}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
      transition={{ duration: reducedMotion ? 0.08 : 0.18, ease: MOTION_EASING.easeOut }}
      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center rounded-[var(--radius-panel)] border bg-[#0B2117]/95 px-4 py-1.5 text-center shadow-[0_6px_22px_rgba(0,0,0,0.58)] ${ANNOUNCEMENT_TONE_STYLES[tone]}`}
    >
      <span
        style={{ fontFamily: 'var(--font-hud)' }}
        className="text-sm font-extrabold leading-none tracking-[0.14em] uppercase whitespace-nowrap"
      >
        {headline}
      </span>
      {subtext ? (
        <span className="mt-0.5 text-[10px] font-medium text-[#A9BCB0] whitespace-nowrap">
          {subtext}
        </span>
      ) : null}
    </motion.div>
  );
}

function PileCollectionVisual({
  fromPoint,
  toPoint,
  pileCount,
  durationMs,
  reducedMotion,
}: {
  fromPoint: { x: number; y: number };
  toPoint: { x: number; y: number };
  pileCount: number;
  durationMs: number;
  reducedMotion: boolean;
}) {
  useEffect(() => {
    audioService.play('collect');
  }, []);

  const proxyCount = Math.min(MOTION_BOUNDS.maxCollectionProxies, Math.max(3, Math.min(pileCount, 8)));
  const durSec = Math.max(0.12, durationMs / 1000);
  const dx = toPoint.x - fromPoint.x;
  const dy = toPoint.y - fromPoint.y;

  return (
    <div data-testid="motion-pile-collection" className="absolute inset-0">
      {Array.from({ length: proxyCount }, (_, idx) => (
        <motion.div
          key={idx}
          style={{
            position: 'absolute',
            left: `${fromPoint.x - 20}px`,
            top: `${fromPoint.y - 28}px`,
          }}
          initial={{ x: (idx - 2) * 3, y: (idx - 2) * 1.5, rotate: (idx - 2) * 4, opacity: 0.96 }}
          animate={
            reducedMotion
              ? { x: dx, y: dy, opacity: [0.9, 0] }
              : {
                  x: [(idx - 2) * 3, dx * 0.5, dx],
                  y: [(idx - 2) * 1.5, dy * 0.5 - 16, dy],
                  rotate: [(idx - 2) * 4, 0, (idx - 2) * 2],
                  scale: [1, 0.95, 0.82],
                  opacity: [0.96, 1, 0],
                }
          }
          transition={{
            duration: durSec,
            delay: reducedMotion ? 0 : idx * 0.025,
            ease: MOTION_EASING.easeInOut,
          }}
        >
          <CardBack width={40} label="" />
        </motion.div>
      ))}

      <motion.div
        style={{ left: `${toPoint.x}px`, top: `${Math.max(36, toPoint.y - 28)}px` }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: [0, 1, 1, 0], y: [8, -4, -10, -14] }}
        transition={{ duration: durSec, ease: MOTION_EASING.easeOut }}
        className="absolute -translate-x-1/2 rounded-full border border-gold/75 bg-surface-raised/95 px-2.5 py-0.5 text-xs font-bold text-gold shadow-[var(--shadow-control)] whitespace-nowrap"
      >
        +{pileCount} {pileCount === 1 ? 'card' : 'cards'}
      </motion.div>
    </div>
  );
}

function PileDiscardVisual({
  fromPoint,
  pileCount,
  durationMs,
  reducedMotion,
}: {
  fromPoint: { x: number; y: number };
  pileCount: number;
  durationMs: number;
  reducedMotion: boolean;
}) {
  useEffect(() => {
    audioService.play('collect');
  }, []);

  const proxyCount = Math.min(MOTION_BOUNDS.maxDiscardProxies, Math.max(2, pileCount));
  const durSec = Math.max(0.11, durationMs / 1000);

  return (
    <div data-testid="motion-pile-discard" className="absolute inset-0">
      {Array.from({ length: proxyCount }, (_, idx) => (
        <motion.div
          key={idx}
          style={{
            position: 'absolute',
            left: `${fromPoint.x - 20}px`,
            top: `${fromPoint.y - 28}px`,
          }}
          initial={{ x: (idx - 1) * 4, y: 0, rotate: (idx - 1) * 5, opacity: 0.95 }}
          animate={
            reducedMotion
              ? { opacity: 0 }
              : {
                  x: 110 + idx * 10,
                  y: -28 - idx * 4,
                  rotate: 18 + idx * 4,
                  scale: 0.78,
                  opacity: 0,
                }
          }
          transition={{
            duration: durSec,
            delay: reducedMotion ? 0 : idx * 0.02,
            ease: MOTION_EASING.easeInOut,
          }}
        >
          <CardBack width={40} label="" />
        </motion.div>
      ))}
    </div>
  );
}

function VictoryBurstVisual({
  center,
  durationMs,
}: {
  center: { x: number; y: number };
  durationMs: number;
}) {
  useEffect(() => {
    audioService.play('victory');
    audioService.vibrate('victory');
  }, []);

  const durSec = Math.max(0.45, durationMs / 1000);

  return (
    <div
      data-testid="motion-victory-burst"
      style={{ left: `${center.x}px`, top: `${center.y}px` }}
      className="absolute -translate-x-1/2 -translate-y-1/2"
    >
      {/* Subtle gold halo */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1.8, opacity: [0, 0.55, 0] }}
        transition={{ duration: durSec, ease: MOTION_EASING.easeOut }}
        className="h-28 w-28 rounded-full border-2 border-gold/80 bg-gold/15"
      />
      {/* Bounded lightweight celebration particles */}
      {VICTORY_PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            position: 'absolute',
            left: '50%',
            top: '50%',
          }}
          className={p.isGold ? 'rounded-[2px] bg-gold-highlight' : 'rounded-full bg-card-face'}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.5 }}
          animate={{
            x: p.dx,
            y: p.dy,
            rotate: p.rotate,
            opacity: [0, 1, 1, 0],
            scale: [0.5, 1.1, 0.85],
          }}
          transition={{ duration: durSec, ease: MOTION_EASING.easeOut }}
        />
      ))}
    </div>
  );
}
