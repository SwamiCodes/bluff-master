import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  formatRankQuantity,
  RANK_SINGULAR_LABELS,
  type ChallengeRevealView,
  type LatestClaimView,
  type Rank,
} from '@free-arena/contracts';
import { CardCountBadge, StatusPill } from '../../components/ui';
import { useReducedMotionPreference } from '../../platform/useReducedMotion';
import { useSettingsStore } from '../../stores/settingsStore';
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard } from '../cards';
import { audioService, MOTION_EASING } from '../presentation';

export interface CenterPileProps {
  pileCount: number;
  activeRank: Rank | null;
  latestClaim: LatestClaimView | null;
  challengeReveal: ChallengeRevealView | null;
  statusMessage: string;
  localPlayerId?: string;
  compact?: boolean;
}

const STACK_OFFSETS = [
  { x: -6, y: 3, rot: -7 },
  { x: -2, y: 1, rot: -2 },
  { x: 2, y: -1, rot: 3 },
  { x: 5, y: -2, rot: 7 },
  { x: 0, y: -3, rot: 0 },
] as const;

const REVEAL_FADE_START_MS = 9_700;
const REVEAL_AUTO_DISMISS_MS = 10_000;

/**
 * Face-down center pile + round claim status (WIREFRAMES.md §5, GAME-RULES.md §6-8).
 * Represents large piles with a bounded stack of 1-5 visual CardBack proxies.
 * Renders faces ONLY when `challengeReveal` is explicitly authorized, with a clean
 * 10s auto-fade that never pauses or alters the authoritative 30s turn deadline.
 */
export function CenterPile({
  pileCount,
  activeRank,
  latestClaim,
  challengeReveal,
  statusMessage,
  localPlayerId,
  compact = false,
}: CenterPileProps) {
  const reducedMotion = useReducedMotionPreference();
  const vibrationEnabled = useSettingsStore((s) => s.vibration);
  const [flippedCount, setFlippedCount] = useState(0);
  const [fadingRevealKey, setFadingRevealKey] = useState<string | null>(null);
  const [dismissedRevealKey, setDismissedRevealKey] = useState<string | null>(null);

  const revealKey = challengeReveal
    ? `${challengeReveal.challengerId}-${challengeReveal.claimantId}-${challengeReveal.pileCountCollected}-${challengeReveal.revealedCards.map((c) => c.id).join(',')}`
    : null;

  useEffect(() => {
    if (!challengeReveal || !revealKey) {
      setFlippedCount(0);
      return;
    }

    audioService.play('challenge', `chal-${revealKey}`);
    if (vibrationEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const localWon = localPlayerId !== undefined && challengeReveal.challengeWinnerId === localPlayerId;
      navigator.vibrate(localWon ? [18, 28, 18] : 30);
    }

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (reducedMotion) {
      setFlippedCount(challengeReveal.revealedCards.length);
    } else {
      setFlippedCount(0);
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
    }

    if (challengeReveal.nextRoundOpenerId !== null) {
      timers.push(
        setTimeout(() => {
          setFadingRevealKey(revealKey);
        }, REVEAL_FADE_START_MS),
      );
      timers.push(
        setTimeout(() => {
          setDismissedRevealKey(revealKey);
        }, REVEAL_AUTO_DISMISS_MS),
      );
    }

    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [challengeReveal, revealKey, reducedMotion, vibrationEnabled, localPlayerId]);

  const proxyCount =
    pileCount <= 0 ? 0 : pileCount === 1 ? 1 : pileCount <= 4 ? 2 : pileCount <= 12 ? 3 : pileCount <= 28 ? 4 : 5;
  const backWidth = compact ? 28 : 46;
  const backHeight = Math.round((backWidth * 7) / 5);

  const showReveal = Boolean(challengeReveal && revealKey && dismissedRevealKey !== revealKey);

  if (showReveal && challengeReveal) {
    const cardCount = challengeReveal.revealedCards.length;
    const revealCardWidth = cardCount > 4 ? (compact ? 32 : 42) : compact ? 38 : 50;
    const allFlipped = flippedCount >= cardCount;
    const isTruthful = challengeReveal.isTruthful;
    const isLocalWinner =
      localPlayerId !== undefined && challengeReveal.challengeWinnerId === localPlayerId;
    const isLocalLoser =
      localPlayerId !== undefined && challengeReveal.challengeLoserId === localPlayerId;
    const isLocalCollector =
      localPlayerId !== undefined && challengeReveal.pileCollectorId === localPlayerId;
    const isLocalOpener =
      localPlayerId !== undefined && challengeReveal.nextRoundOpenerId === localPlayerId;

    const personalBadge = isLocalWinner
      ? 'CHALLENGE WON'
      : isLocalLoser
        ? isTruthful
          ? 'CHALLENGE FAILED'
          : 'YOU WERE CAUGHT!'
        : `${challengeReveal.challengeWinnerName} Won`;

    const cardWord = challengeReveal.pileCountCollected === 1 ? 'card' : 'cards';
    const collectorDisplay = isLocalCollector ? 'You' : challengeReveal.collectorName;
    const takeVerb = collectorDisplay.toLowerCase() === 'you' ? 'take' : 'takes';

    const nextTurnLabel =
      challengeReveal.nextRoundOpenerId === null
        ? null
        : isLocalOpener
          ? 'YOUR TURN'
          : `${challengeReveal.nextRoundOpenerName ?? 'Next'}'s TURN`;

    const nextOpenerFooter =
      challengeReveal.nextRoundOpenerId === null
        ? 'Match decided'
        : isLocalOpener
          ? 'You open next'
          : `${challengeReveal.nextRoundOpenerName ?? 'Winner'} opens next`;

    const isFadingOut = fadingRevealKey === revealKey;

    return (
      <motion.div
        data-testid="center-pile"
        data-challenge-reveal="true"
        data-challenge-outcome={isTruthful ? 'truthful' : 'bluff'}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 4 }}
        animate={
          isFadingOut
            ? { opacity: 0, scale: reducedMotion ? 1 : 0.96, y: reducedMotion ? 0 : -4 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{
          duration: isFadingOut ? (reducedMotion ? 0.12 : 0.28) : reducedMotion ? 0.1 : 0.2,
          ease: MOTION_EASING.easeOut,
        }}
        className={`relative flex max-w-[390px] flex-col items-center overflow-hidden rounded-[var(--radius-panel)] border bg-gradient-to-b from-[#162A22]/96 to-[#0C1813]/97 text-center shadow-[0_0_32px_rgba(0,0,0,0.65),0_18px_42px_rgba(0,0,0,0.75)] backdrop-blur-md ${compact ? 'gap-1.5 px-3 py-2' : 'gap-2 px-4 py-3'
          } ${isTruthful ? 'border-success/75' : 'border-danger-text/75'}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent to-transparent opacity-85 ${isTruthful ? 'via-success' : 'via-danger-text'
            }`}
        />

        {/* Standalone Centered Display Headline + Clean 1-line Subtitle */}
        <div className="flex flex-col items-center gap-0.5">
          <div
            data-testid="challenge-headline"
            className={`inline-flex items-center gap-1.5 text-sm font-black tracking-[0.14em] uppercase sm:text-base ${isTruthful ? 'text-success' : 'text-danger-text'
              }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isTruthful ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isTruthful ? 'TRUE CLAIM!' : 'BLUFF CAUGHT!'}</span>
          </div>
          <div className="text-[11px] font-medium text-text-secondary">
            <span className="font-semibold text-text-primary">{challengeReveal.claimantName}</span>{' '}
            claimed{' '}
            <span className="font-semibold text-gold-highlight">
              {formatRankQuantity(challengeReveal.claimedCount, challengeReveal.claimedRank)}
            </span>{' '}
            · {isTruthful ? 'Told the truth' : 'Caught bluffing'}
          </div>
        </div>

        {/* Challenged latest batch cards ONLY */}
        <div
          className={
            cardCount > 4
              ? 'grid grid-cols-4 items-center justify-items-center gap-1.5'
              : 'flex flex-wrap items-center justify-center gap-2'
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
                className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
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

        {/* 2-Pill Outcome Bar + Clean 1-Line Collector/Opener Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: allFlipped ? 1 : 0.35 }}
          transition={{ duration: 0.16 }}
          className="flex flex-col items-center gap-1.5"
        >
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <StatusPill
              tone={isLocalWinner ? 'success' : isLocalLoser ? 'danger' : 'gold'}
              className="!py-0.5 !text-[10px] font-extrabold tracking-wide uppercase"
            >
              {personalBadge}
            </StatusPill>
            {nextTurnLabel ? (
              <span
                data-testid="challenge-next-opener"
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${isLocalOpener
                  ? 'border-[#FFF1CC]/75 bg-gradient-to-r from-[#F0D69E] to-[#C69C58] text-[#141F17] shadow-[0_0_12px_rgba(229,197,139,0.35)]'
                  : 'border-gold/50 bg-arena-bg/85 text-gold-highlight'
                  }`}
              >
                {nextTurnLabel}
              </span>
            ) : null}
          </div>

          <div
            data-testid="challenge-outcome-summary"
            className="text-[11px] font-medium text-text-secondary"
          >
            <span className="font-semibold text-text-primary">{collectorDisplay}</span> {takeVerb}{' '}
            <span className="font-mono font-bold text-text-primary tabular-nums">
              {challengeReveal.pileCountCollected}
            </span>{' '}
            {cardWord} ·{' '}
            <span className="font-semibold text-gold-highlight">{nextOpenerFooter}</span>
          </div>
        </motion.div>

        {/* Subtle 10s auto-fade progress hairline along bottom edge */}
        {challengeReveal.nextRoundOpenerId !== null && !reducedMotion ? (
          <motion.div
            key={`bar-${revealKey}`}
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: REVEAL_AUTO_DISMISS_MS / 1000, ease: 'linear' }}
            className={`absolute inset-x-0 bottom-0 h-[2px] origin-left ${isTruthful
              ? 'bg-gradient-to-r from-success/90 to-gold-highlight/90'
              : 'bg-gradient-to-r from-danger-text/90 to-gold-highlight/90'
              }`}
          />
        ) : null}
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
          className={`rounded-full border border-gold/75 bg-arena-bg/80 font-semibold text-gold shadow-[0_2px_6px_rgba(0,0,0,0.3)] ${compact ? 'px-1.5 py-0 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
            }`}
        >
          Rank: {RANK_SINGULAR_LABELS[activeRank]}
        </span>
      ) : (
        <span
          className={`rounded-full border border-border-control/70 bg-arena-bg/70 font-medium text-text-secondary ${compact ? 'px-1.5 py-0 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
            }`}
        >
          Opening Round
        </span>
      )}
    </div>
  );

  const statusPill = latestClaim ? (
    <div
      className={`rounded-full border border-border-subtle/80 bg-arena-bg/75 font-semibold text-text-primary shadow-[0_2px_8px_rgba(0,0,0,0.28)] ${compact ? 'px-2 py-0 text-[10px]' : 'px-3 py-0.5 text-xs'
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
      className={`truncate rounded-full bg-arena-bg/50 font-medium text-text-secondary ${compact ? 'max-w-[200px] px-2 py-0 text-[10px]' : 'max-w-[260px] px-2.5 py-0.5 text-[11px]'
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
