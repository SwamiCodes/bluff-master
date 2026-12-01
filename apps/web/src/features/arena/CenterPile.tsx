import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  formatRankQuantity,
  RANK_SINGULAR_LABELS,
  type ChallengeRevealView,
  type LatestClaimView,
  type Rank,
} from '@free-arena/contracts';
import { CardCountBadge, StatusPill } from '../../components/ui';
import { useReducedMotionPreference } from '../../platform/useReducedMotion';
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard } from '../cards';
import { audioService, MOTION_EASING } from '../presentation';

export interface CenterPileProps {
  pileCount: number;
  activeRank: Rank | null;
  latestClaim: LatestClaimView | null;
  challengeReveal: ChallengeRevealView | null;
  statusMessage: string;
  compact?: boolean;
}

const STACK_OFFSETS = [
  { x: -6, y: 3, rot: -7 },
  { x: -2, y: 1, rot: -2 },
  { x: 2, y: -1, rot: 3 },
  { x: 5, y: -2, rot: 7 },
  { x: 0, y: -3, rot: 0 },
] as const;

/**
 * Face-down center pile + round claim status (WIREFRAMES.md §5, GAME-RULES.md §6-8).
 * Represents large piles with a bounded stack of 1-5 visual CardBack proxies.
 * Renders faces ONLY when `challengeReveal` is explicitly authorized.
 */
export function CenterPile({
  pileCount,
  activeRank,
  latestClaim,
  challengeReveal,
  statusMessage,
  compact = false,
}: CenterPileProps) {
  const reducedMotion = useReducedMotionPreference();
  const [flippedCount, setFlippedCount] = useState(0);

  const revealKey = challengeReveal
    ? `${challengeReveal.challengerId}-${challengeReveal.claimantId}-${challengeReveal.revealedCards.map((c) => c.id).join(',')}`
    : null;

  useEffect(() => {
    if (!challengeReveal || !revealKey) {
      setFlippedCount(0);
      return;
    }

    audioService.play('challenge', `chal-${revealKey}`);

    if (reducedMotion) {
      setFlippedCount(challengeReveal.revealedCards.length);
      return;
    }

    setFlippedCount(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const total = challengeReveal.revealedCards.length;
    const stepMs = Math.min(65, Math.max(35, Math.floor(260 / Math.max(1, total))));

    for (let i = 0; i < total; i += 1) {
      timers.push(
        setTimeout(() => {
          setFlippedCount((prev) => Math.max(prev, i + 1));
          if (i === 0 || i === total - 1) {
            audioService.play('flip', `flip-${revealKey}-${i}`);
          }
        }, 120 + i * stepMs),
      );
    }

    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [challengeReveal, revealKey, reducedMotion]);

  const proxyCount =
    pileCount <= 0 ? 0 : pileCount === 1 ? 1 : pileCount <= 4 ? 2 : pileCount <= 12 ? 3 : pileCount <= 28 ? 4 : 5;
  const backWidth = compact ? 28 : 46;
  const backHeight = Math.round((backWidth * 7) / 5);

  if (challengeReveal) {
    const cardCount = challengeReveal.revealedCards.length;
    const revealCardWidth = cardCount > 4 ? (compact ? 36 : 46) : compact ? 42 : 54;
    const allFlipped = flippedCount >= cardCount;

    return (
      <motion.div
        data-testid="center-pile"
        data-challenge-reveal="true"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0.1 : 0.2, ease: MOTION_EASING.easeOut }}
        className="flex max-w-[360px] flex-col items-center gap-1.5 rounded-[var(--radius-panel)] border border-gold/75 bg-arena-bg/92 px-3 py-2 text-center shadow-[var(--shadow-dialog)]"
      >
        <div className="text-[11px] font-semibold text-gold">
          {challengeReveal.challengerName} challenged {challengeReveal.claimantName} · Claim:{' '}
          {formatRankQuantity(challengeReveal.claimedCount, challengeReveal.claimedRank)}
        </div>
        <div
          className={
            cardCount > 4
              ? 'grid grid-cols-4 items-center justify-items-center gap-1.5'
              : 'flex flex-wrap items-center justify-center gap-1.5'
          }
        >
          {challengeReveal.revealedCards.map((card, idx) => {
            const isFlipped = idx < flippedCount;
            return (
              <motion.div
                key={card.id}
                initial={reducedMotion ? { opacity: 0.7 } : { scaleX: 1, y: 6, opacity: 0.9 }}
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : isFlipped
                      ? { scaleX: [0.08, 1], y: 0, opacity: 1 }
                      : { scaleX: 1, y: 0, opacity: 0.95 }
                }
                transition={{ duration: reducedMotion ? 0.08 : 0.18, ease: MOTION_EASING.easeOut }}
              >
                {isFlipped ? (
                  <PlayingCard
                    card={card}
                    study={APPROVED_TYPOGRAPHY_STUDY}
                    width={revealCardWidth}
                    revealed
                    interactive={false}
                  />
                ) : (
                  <CardBack width={revealCardWidth} label="Hidden challenged card" />
                )}
              </motion.div>
            );
          })}
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: allFlipped ? 1 : 0.35 }}
          transition={{ duration: 0.16 }}
        >
          <StatusPill tone={challengeReveal.claimWasTrue ? 'success' : 'danger'}>
            {challengeReveal.claimWasTrue ? 'Claim was true' : 'Bluff caught!'} ·{' '}
            {challengeReveal.collectorName} collects {challengeReveal.pileCountCollected}
          </StatusPill>
        </motion.div>
      </motion.div>
    );
  }

  const stackElement = (
    <div
      data-testid="center-pile-stack"
      className="relative flex items-center justify-center"
      style={{
        width: `${backWidth + (compact ? 14 : 18)}px`,
        height: `${backHeight + (compact ? 4 : 8)}px`,
      }}
      aria-hidden="true"
    >
      {proxyCount === 0 ? (
        <div
          style={{ width: `${backWidth}px`, height: `${backHeight}px` }}
          className="rounded-[6%] border border-dashed border-gold/45 bg-arena-bg/20 shadow-[inset_0_0_12px_rgba(0,0,0,0.22)]"
        />
      ) : (
        STACK_OFFSETS.slice(0, proxyCount).map((pos, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              transform: `translate(${pos.x}px, ${pos.y}px) rotate(${pos.rot}deg)`,
              zIndex: idx + 1,
            }}
          >
            <CardBack width={backWidth} label="" />
          </div>
        ))
      )}
    </div>
  );

  const metaPills = (
    <div className={`flex flex-wrap items-center justify-center ${compact ? 'gap-1' : 'gap-1.5'}`}>
      <CardCountBadge count={pileCount} label="Pile" compact={compact} />
      {activeRank ? (
        <span
          className={`rounded-full border border-gold/75 bg-arena-bg/80 font-semibold text-gold shadow-[0_2px_6px_rgba(0,0,0,0.3)] ${
            compact ? 'px-1.5 py-0 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
          }`}
        >
          Rank: {RANK_SINGULAR_LABELS[activeRank]}
        </span>
      ) : (
        <span
          className={`rounded-full border border-border-control/70 bg-arena-bg/70 font-medium text-text-secondary ${
            compact ? 'px-1.5 py-0 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
          }`}
        >
          Opening Round
        </span>
      )}
    </div>
  );

  const statusPill = latestClaim ? (
    <div
      className={`rounded-full border border-border-subtle/80 bg-arena-bg/75 font-semibold text-text-primary shadow-[0_2px_8px_rgba(0,0,0,0.28)] ${
        compact ? 'px-2 py-0 text-[10px]' : 'px-3 py-0.5 text-xs'
      }`}
    >
      {latestClaim.claimantName} claimed{' '}
      <span className="text-gold-highlight">
        {formatRankQuantity(latestClaim.count, latestClaim.rank)}
      </span>
      {latestClaim.isFinalClaim ? (
        <span className="ml-1.5 rounded bg-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-warning uppercase">
          Final
        </span>
      ) : null}
    </div>
  ) : (
    <div
      className={`truncate rounded-full bg-arena-bg/50 font-medium text-text-secondary ${
        compact ? 'max-w-[200px] px-2 py-0 text-[10px]' : 'max-w-[260px] px-2.5 py-0.5 text-[11px]'
      }`}
    >
      {statusMessage}
    </div>
  );

  return (
    <div
      data-testid="center-pile"
      className={`flex flex-col items-center justify-center text-center ${compact ? 'gap-0.5 pt-2' : 'gap-1.5'}`}
    >
      {compact ? (
        <>
          {stackElement}
          {metaPills}
          {latestClaim ? statusPill : null}
        </>
      ) : (
        <>
          {metaPills}
          {stackElement}
          {statusPill}
        </>
      )}
    </div>
  );
}
