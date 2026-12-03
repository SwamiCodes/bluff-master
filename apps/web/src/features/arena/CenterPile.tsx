import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  formatRankQuantity,
  type ChallengeRevealView,
  type LatestClaimView,
  type Rank,
} from '@free-arena/contracts';
import { StatusPill } from '../../components/ui';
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
  isLocalTurn?: boolean;
  activeActorName?: string | null;
  compact?: boolean;
  /** Extra-tight density for short landscape stages (<195px stage height, e.g. 568x320) */
  ultraCompact?: boolean;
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
 * Face-down center pile + Central Claim HUD (tableUI.md §9 & §11, New_Game_rules.md §6–8).
 * - Active round: CURRENT RANK + big bold rank glyph above the face-down pile;
 *   latest claim quantity/rank, claimant name, and total pile count below.
 * - Opening round: NEW ROUND + "Choose any rank" (opener only) or "{Name}'s turn".
 * - Challenge reveal: Renders challenged latest batch ONLY with a smooth 10s auto-fade
 *   that never pauses or alters the authoritative 30s turn deadline.
 */
export function CenterPile({
  pileCount,
  activeRank,
  latestClaim,
  challengeReveal,
  statusMessage,
  localPlayerId,
  isLocalTurn = false,
  activeActorName = null,
  compact = false,
  ultraCompact = false,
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
  const backWidth = ultraCompact ? 22 : compact ? 28 : 44;
  const backHeight = Math.round((backWidth * 7) / 5);

  const showReveal = Boolean(challengeReveal && revealKey && dismissedRevealKey !== revealKey);

  if (showReveal && challengeReveal) {
    const cardCount = challengeReveal.revealedCards.length;
    const revealCardWidth =
      cardCount > 4
        ? ultraCompact
          ? 24
          : compact
            ? 28
            : 42
        : ultraCompact
          ? 28
          : compact
            ? 32
            : 50;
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
          ? 'WRONG CALL!'
          : 'YOU GOT CAUGHT!'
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
          ? 'New round · You open'
          : `New round · ${challengeReveal.nextRoundOpenerName ?? 'Winner'} opens`;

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
        className={`relative flex overflow-hidden rounded-[var(--radius-panel)] border bg-[#0B2117]/96 shadow-[0_12px_36px_rgba(0,0,0,0.68)] backdrop-blur-sm ${
          ultraCompact
            ? 'max-w-[360px] flex-row items-center gap-2.5 px-2.5 py-1.5 text-left'
            : compact
              ? 'max-w-[390px] flex-col items-center gap-1 px-3 py-1.5 text-center'
              : 'max-w-[390px] flex-col items-center gap-2 px-4 py-3 text-center'
        } ${isTruthful ? 'border-[#73C99A]/80' : 'border-[#F08373]/80'}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent to-transparent opacity-85 ${
            isTruthful ? 'via-[#73C99A]' : 'via-[#F08373]'
          }`}
        />

        {ultraCompact ? (
          <>
            {/* Compact horizontal cards on left for ultra-short landscape screens (e.g. 568x320) */}
            <div className="flex shrink-0 items-center justify-center gap-1">
              {challengeReveal.revealedCards.slice(0, 4).map((card, idx) => {
                const isFlipped = idx < flippedCount;
                return (
                  <div key={card.id} className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]">
                    {isFlipped ? (
                      <PlayingCard
                        card={card}
                        study={APPROVED_TYPOGRAPHY_STUDY}
                        width={26}
                        revealed
                        interactive={false}
                      />
                    ) : (
                      <CardBack width={26} label="Hidden challenged card" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex min-w-0 flex-col items-start gap-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  data-testid="challenge-headline"
                  className={`inline-flex items-center gap-1 text-xs font-extrabold tracking-[0.12em] uppercase ${
                    isTruthful ? 'text-[#73C99A]' : 'text-[#F08373]'
                  }`}
                  style={{ fontFamily: 'var(--font-hud)' }}
                >
                  {isTruthful ? 'TRUE CLAIM!' : 'BLUFF CAUGHT!'}
                </span>
                {nextTurnLabel ? (
                  <span
                    data-testid="challenge-next-opener"
                    style={{ fontFamily: 'var(--font-hud)' }}
                    className={`rounded-full border px-2 py-0 text-[9px] font-extrabold tracking-wider uppercase ${
                      isLocalOpener
                        ? 'border-[#FFF1CC]/75 bg-gradient-to-r from-[#F0D69E] to-[#C69C58] text-[#141F17]'
                        : 'border-[#D6B77B]/55 bg-[#0B2117] text-[#D6B77B]'
                    }`}
                  >
                    {nextTurnLabel}
                  </span>
                ) : null}
              </div>
              <div
                data-testid="challenge-outcome-summary"
                className="text-[10px] font-medium text-[#A9BCB0]"
              >
                <span className="font-semibold text-[#FFF8E7]">{collectorDisplay}</span> {takeVerb}{' '}
                <span className="font-mono font-bold text-[#FFF8E7] tabular-nums">
                  {challengeReveal.pileCountCollected}
                </span>{' '}
                {cardWord} ·{' '}
                <span className="font-semibold text-[#D6B77B]">{nextOpenerFooter}</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Standalone Centered Display Headline + Clean 1-line Subtitle */}
            <div className="flex flex-col items-center gap-0.5">
              <div
                data-testid="challenge-headline"
                className={`inline-flex items-center gap-1 font-extrabold tracking-[0.14em] uppercase ${
                  compact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
                } ${isTruthful ? 'text-[#73C99A]' : 'text-[#F08373]'}`}
                style={{ fontFamily: 'var(--font-hud)' }}
              >
                {isTruthful ? (
                  <CheckCircle2 className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
                ) : (
                  <ShieldAlert className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
                )}
                <span>{isTruthful ? 'TRUE CLAIM!' : 'BLUFF CAUGHT!'}</span>
              </div>
              <div className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-medium text-[#A9BCB0]`}>
                <span className="font-semibold text-[#FFF8E7]">{challengeReveal.claimantName}</span>{' '}
                claimed{' '}
                <span className="font-semibold text-[#D6B77B]">
                  {formatRankQuantity(challengeReveal.claimedCount, challengeReveal.claimedRank)}
                </span>{' '}
                · {isTruthful ? 'Told the truth' : 'Was bluffing'}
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
                    style={{ fontFamily: 'var(--font-hud)' }}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider uppercase ${
                      isLocalOpener
                        ? 'border-[#FFF1CC]/75 bg-gradient-to-r from-[#F0D69E] to-[#C69C58] text-[#141F17] shadow-[0_0_12px_rgba(214,183,123,0.35)]'
                        : 'border-[#D6B77B]/55 bg-[#0B2117] text-[#D6B77B]'
                    }`}
                  >
                    {nextTurnLabel}
                  </span>
                ) : null}
              </div>

              <div
                data-testid="challenge-outcome-summary"
                className="text-[11px] font-medium text-[#A9BCB0]"
              >
                <span className="font-semibold text-[#FFF8E7]">{collectorDisplay}</span> {takeVerb}{' '}
                <span className="font-mono font-bold text-[#FFF8E7] tabular-nums">
                  {challengeReveal.pileCountCollected}
                </span>{' '}
                {cardWord} ·{' '}
                <span className="font-semibold text-[#D6B77B]">{nextOpenerFooter}</span>
              </div>
            </motion.div>
          </>
        )}

        {/* Subtle 10s auto-fade progress hairline along bottom edge */}
        {challengeReveal.nextRoundOpenerId !== null && !reducedMotion ? (
          <motion.div
            key={`bar-${revealKey}`}
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: REVEAL_AUTO_DISMISS_MS / 1000, ease: 'linear' }}
            className={`absolute inset-x-0 bottom-0 h-[2px] origin-left ${
              isTruthful
                ? 'bg-gradient-to-r from-[#73C99A]/90 to-[#D6B77B]/90'
                : 'bg-gradient-to-r from-[#F08373]/90 to-[#D6B77B]/90'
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
          className="rounded-[6%] border border-dashed border-[#D6B77B]/45 bg-[#0B2117]/25 shadow-[inset_0_0_12px_rgba(0,0,0,0.22)]"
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
            className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.36)]"
          >
            <CardBack width={backWidth} label="" />
          </div>
        ))
      )}
    </div>
  );

  // Opening round state (no locked rank yet — tableUI.md §9)
  if (!activeRank) {
    const openingSubline = isLocalTurn
      ? 'Choose any rank'
      : activeActorName
        ? `${activeActorName}'s turn`
        : statusMessage;

    return (
      <div
        data-testid="center-pile"
        data-round-state="opening"
        className={`flex flex-col items-center justify-center text-center ${
          compact ? 'gap-1' : 'gap-2'
        }`}
      >
        <div className="flex flex-col items-center leading-tight">
          <span
            style={{ fontFamily: 'var(--font-hud)' }}
            className={`font-extrabold tracking-[0.2em] text-[#D6B77B] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            NEW ROUND
          </span>
          <span
            style={{ fontFamily: 'var(--font-ui)' }}
            className={`mt-0.5 font-medium drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${isLocalTurn ? 'text-[#FFF8E7]' : 'text-[#A9BCB0]'}`}
          >
            {openingSubline}
          </span>
        </div>

        {stackElement}
      </div>
    );
  }

  // Active fixed-rank round Central Claim HUD (tableUI.md §9)
  const pileCountText = `${pileCount} ${pileCount === 1 ? 'card' : 'cards'} in pile`;

  return (
    <div
      data-testid="center-pile"
      data-round-state="active"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'gap-0.5' : 'gap-1.5'
      }`}
    >
      {/* Top: CURRENT RANK + Bold Rank Glyph */}
      {ultraCompact ? (
        <div className="flex items-baseline justify-center gap-1.5 leading-none">
          <span
            style={{ fontFamily: 'var(--font-ui)' }}
            className="text-[8px] font-semibold tracking-[0.18em] text-[#A9BCB0] uppercase"
          >
            RANK
          </span>
          <span
            data-testid="current-rank-value"
            style={{ fontFamily: 'var(--font-brand)' }}
            className="text-sm font-extrabold leading-none text-[#FFF8E7] drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
          >
            {activeRank}
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center leading-none">
          <span
            style={{ fontFamily: 'var(--font-ui)' }}
            className={`font-semibold tracking-[0.22em] text-[#A9BCB0] uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)] ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
          >
            CURRENT RANK
          </span>
          <span
            data-testid="current-rank-value"
            style={{ fontFamily: 'var(--font-brand)' }}
            className={`font-extrabold leading-none text-[#FFF8E7] drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] ${
              compact ? 'mt-0.5 text-lg' : 'mt-0.5 text-2xl sm:text-[28px]'
            }`}
          >
            {activeRank}
          </span>
        </div>
      )}

      {/* Middle: Preserved Face-Down Pile Stack */}
      {stackElement}

      {/* Bottom: Latest Claim Quantity + Claimant + Separate Total Pile Count */}
      {latestClaim ? (
        <div className="flex flex-col items-center leading-tight">
          <div className="flex items-center justify-center gap-1.5">
            <span
              data-testid="latest-claim-quantity"
              style={{ fontFamily: 'var(--font-hud)' }}
              className={`font-bold tracking-[0.06em] text-[#FFF8E7] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)] ${
                compact ? 'text-sm' : 'text-lg'
              }`}
            >
              {formatRankQuantity(latestClaim.count, latestClaim.rank)}
            </span>
            {latestClaim.isFinalClaim ? (
              <span
                style={{ fontFamily: 'var(--font-hud)' }}
                className="rounded border border-[#E5A84B]/80 bg-[#E5A84B]/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#F2D399] uppercase"
              >
                FINAL
              </span>
            ) : null}
          </div>

          {compact ? (
            <div
              style={{ fontFamily: 'var(--font-ui)' }}
              className="text-[10px] font-medium text-[#A9BCB0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
            >
              <span className="font-semibold text-[#FFF8E7]">{latestClaim.claimantName}</span>
              {' · '}
              <span className="tabular-nums text-[#D6B77B]">Pile {pileCount}</span>
            </div>
          ) : (
            <>
              <div
                style={{ fontFamily: 'var(--font-ui)' }}
                className="text-xs font-medium text-[#A9BCB0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
              >
                Claimed by{' '}
                <span className="font-semibold text-[#FFF8E7]">{latestClaim.claimantName}</span>
              </div>
              <div
                data-testid="pile-total-count"
                style={{ fontFamily: 'var(--font-ui)' }}
                className="mt-0.5 text-[11px] font-semibold tabular-nums text-[#D6B77B] drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
              >
                {pileCountText}
              </div>
            </>
          )}
        </div>
      ) : (
        <div
          data-testid="pile-total-count"
          style={{ fontFamily: 'var(--font-ui)' }}
          className="text-[11px] font-semibold tabular-nums text-[#D6B77B]"
        >
          {pileCountText}
        </div>
      )}
    </div>
  );
}
