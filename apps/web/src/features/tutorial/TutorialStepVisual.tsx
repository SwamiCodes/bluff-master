import { Check, Clock, Layers, ShieldAlert, Sparkles, Trophy, X } from 'lucide-react';
import type { VisibleCard } from '@free-arena/contracts';
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard } from '../cards';

export interface TutorialStepVisualProps {
  step: number;
}

const STEP_1_HAND: readonly VisibleCard[] = [
  { id: 'tut-s1-as', rank: 'A', suit: 'spades' },
  { id: 'tut-s1-qh', rank: 'Q', suit: 'hearts' },
  { id: 'tut-s1-10d', rank: '10', suit: 'diamonds' },
];

const STEP_2_OPENING_CARDS: readonly VisibleCard[] = [
  { id: 'tut-s2-ks', rank: 'K', suit: 'spades' },
  { id: 'tut-s2-kd', rank: 'K', suit: 'diamonds' },
];

const STEP_4_BLUFF_CAUGHT: readonly VisibleCard[] = [
  { id: 'tut-s4-qh', rank: 'Q', suit: 'hearts' },
  { id: 'tut-s4-jd', rank: 'J', suit: 'diamonds' },
];

const STEP_4_TRUE_CLAIM: readonly VisibleCard[] = [
  { id: 'tut-s4-qc', rank: 'Q', suit: 'clubs' },
  { id: 'tut-s4-qd', rank: 'Q', suit: 'diamonds' },
];

const STEP_5_FINAL_CARD: VisibleCard = { id: 'tut-s5-ah', rank: 'A', suit: 'hearts' };

/**
 * Shared miniature casino table frame matching the live Bluff Master arena felt,
 * mahogany rail, and HUD aesthetics.
 */
function MiniArenaFrame({
  badge,
  children,
}: {
  badge: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-[var(--radius-panel)] border border-gold/30 bg-[#0A1410] p-2.5 shadow-[inset_0_1px_0_rgba(229,197,139,0.16),0_12px_28px_rgba(0,0,0,0.45)] sm:p-3"
      aria-hidden="true"
    >
      {/* Subtle casino backdrop glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(31,106,71,0.22),transparent_65%)]" />

      {/* Miniature top chrome bar (screenshot-style framing) */}
      <div className="relative z-10 mb-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-[#0E1E17]/90 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-gold">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
          <span>{badge}</span>
        </span>
        <span className="hidden shrink-0 text-[10px] font-medium tracking-[0.08em] uppercase text-text-secondary/75 sm:inline">
          Live Table View
        </span>
      </div>

      {/* Emerald oval felt with mahogany wood rim */}
      <div className="relative overflow-hidden rounded-[22px] border-[3px] border-[#523320] bg-[radial-gradient(ellipse_at_center,#256F4C_0%,#154C34_72%,#0F3B28_100%)] px-3 py-3.5 shadow-[inset_0_0_0_1.5px_rgba(229,197,139,0.42),inset_0_10px_28px_rgba(0,0,0,0.45)] sm:px-4 sm:py-4">
        {/* Subtle felt grid texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}

function MiniSeatPill({
  initials,
  name,
  cards,
  active = false,
}: {
  initials: string;
  name: string;
  cards: string;
  active?: boolean;
}) {
  return (
    <div
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.35)]',
        active
          ? 'border-gold/80 bg-[#10241B]/95 text-text-primary'
          : 'border-gold/25 bg-[#0C1914]/90 text-text-secondary',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-bold',
          active
            ? 'border-gold bg-gold/20 text-gold'
            : 'border-gold/30 bg-[#142920] text-text-primary/85',
        ].join(' ')}
      >
        {initials}
      </span>
      <div className="leading-tight">
        <div className="font-semibold text-text-primary">{name}</div>
        <div className="text-[9px] text-text-secondary">{cards}</div>
      </div>
    </div>
  );
}

/**
 * Step 1: Goal of Bluff — miniature 4-player table, deck counts, and "0 cards wins" goal.
 */
function Step1GoalVisual() {
  return (
    <MiniArenaFrame badge="Match Objective">
      <div className="flex flex-col items-center gap-3">
        {/* Opponents row */}
        <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
          <MiniSeatPill initials="AL" name="Alex" cards="7 cards" />
          <MiniSeatPill initials="SA" name="Sam" cards="9 cards" />
          <MiniSeatPill initials="DE" name="Dev" cards="6 cards" />
        </div>

        {/* Center goal callout */}
        <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
          <div className="flex items-center -space-x-4">
            {STEP_1_HAND.map((card, index) => (
              <div
                key={card.id}
                style={{
                  transform: `rotate(${(index - 1) * 7}deg) translateY(${index === 1 ? -3 : 0}px)`,
                }}
              >
                <PlayingCard
                  card={card}
                  study={APPROVED_TYPOGRAPHY_STUDY}
                  width={44}
                  interactive={false}
                />
              </div>
            ))}
          </div>

          <span className="rotate-90 text-sm font-bold text-gold sm:rotate-0" aria-hidden="true">
            →
          </span>

          <div className="flex items-center gap-2 rounded-xl border border-gold/60 bg-[#0D1E17]/95 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.4)] sm:py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/20 text-gold">
              <Trophy className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[11px] font-bold tracking-wide text-gold">0 CARDS LEFT</div>
              <div className="text-[10px] text-text-primary">First to empty wins!</div>
            </div>
          </div>
        </div>

        {/* Deck rule pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-[#0C1B15]/90 px-2.5 py-0.5 text-[10px] font-medium text-text-primary">
            <Layers className="h-3 w-3 text-gold" />
            2–4 Players · 1 Deck (52) · Max 4/play
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-[#0C1B15]/90 px-2.5 py-0.5 text-[10px] font-medium text-text-primary">
            <Layers className="h-3 w-3 text-gold" />
            5–8 Players · 2 Decks (104) · Max 8/play
          </span>
        </div>
      </div>
    </MiniArenaFrame>
  );
}

/**
 * Step 2: Opening & Fixed Rank — select 2 Kings, place face-down, declare "2 Queens" (bluff legal!).
 */
function Step2OpeningVisual() {
  return (
    <MiniArenaFrame badge="Opening · Bluff Example">
      <div className="flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Left: Secret cards picked from hand */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl border border-gold/25 bg-[#0C1B15]/85 px-2 py-2 sm:px-3">
          <span className="text-center text-[9px] font-semibold tracking-[0.08em] uppercase text-text-secondary">
            Secret Hand
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            {STEP_2_OPENING_CARDS.map((card) => (
              <PlayingCard
                key={card.id}
                card={card}
                study={APPROVED_TYPOGRAPHY_STUDY}
                width={40}
                selected
                interactive={false}
              />
            ))}
          </div>
          <span className="text-[10px] font-medium text-gold-highlight">Actually: 2 Kings</span>
        </div>

        {/* Middle arrow */}
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          <span className="hidden rounded-full border border-gold/45 bg-gold/15 px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase text-gold sm:inline-block">
            Face-Down
          </span>
          <span className="text-base font-bold text-gold">→</span>
        </div>

        {/* Right: What everyone sees on the table */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl border border-gold/45 bg-[#0E2219]/92 px-2 py-2 shadow-[0_6px_16px_rgba(0,0,0,0.35)] sm:px-3">
          <div className="flex flex-wrap items-center justify-center gap-1">
            <span className="text-[9px] font-semibold tracking-[0.08em] uppercase text-text-secondary">
              Rank
            </span>
            <span className="rounded bg-gold px-1.5 py-0.5 text-[9px] font-extrabold text-[#121D17]">
              Q · LOCKED
            </span>
          </div>
          <div className="flex items-center -space-x-3 py-0.5">
            <div className="-rotate-6">
              <CardBack width={38} label="Face-down card 1" />
            </div>
            <div className="rotate-6">
              <CardBack width={38} label="Face-down card 2" />
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-text-primary">
            <Sparkles className="h-3 w-3 shrink-0 text-gold" />
            &ldquo;2 Queens&rdquo;
          </span>
        </div>
      </div>
    </MiniArenaFrame>
  );
}

/**
 * Step 3: Playing & Passing — shows active center pile + the 3 live action buttons.
 */
function Step3TurnActionsVisual() {
  return (
    <MiniArenaFrame badge="Your Turn · 3 Choices">
      <div className="flex flex-col items-center gap-3">
        {/* Table state row */}
        <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/25 bg-[#0C1B15]/85 px-3 py-2">
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center -space-x-5">
              <div className="-rotate-8">
                <CardBack width={34} label="Pile card 1" />
              </div>
              <div className="rotate-3">
                <CardBack width={34} label="Pile card 2" />
              </div>
              <div className="rotate-10">
                <CardBack width={34} label="Pile card 3" />
              </div>
            </div>
            <div className="leading-tight">
              <div className="text-[10px] font-semibold tracking-[0.1em] uppercase text-text-secondary">
                Current Rank: <span className="text-xs font-extrabold text-white">Q</span>
              </div>
              <div className="text-[11px] font-semibold text-text-primary">
                Alex claimed &ldquo;2 Queens&rdquo;
              </div>
              <div className="text-[10px] text-gold">5 cards in center pile</div>
            </div>
          </div>

          <span className="rounded-full border border-emerald-400/35 bg-emerald-950/80 px-2.5 py-1 text-[9px] font-semibold text-emerald-200">
            All Pass → Pile Clears
          </span>
        </div>

        {/* Live Action Bar preview */}
        <div className="grid w-full grid-cols-3 gap-2">
          <div className="flex flex-col items-center rounded-lg border border-gold/75 bg-gradient-to-b from-[#DFC080] to-[#B88D48] px-2 py-1.5 text-center text-[#131F19] shadow-[0_4px_12px_rgba(0,0,0,0.35)]">
            <span className="text-[11px] font-extrabold leading-tight">Play as Q</span>
            <span className="text-[9px] font-semibold opacity-85">Add face-down</span>
          </div>

          <div className="flex flex-col items-center rounded-lg border border-gold/30 bg-[#12261E] px-2 py-1.5 text-center text-text-primary shadow-[0_4px_12px_rgba(0,0,0,0.28)]">
            <span className="text-[11px] font-bold leading-tight">Pass</span>
            <span className="text-[9px] text-text-secondary">Skip safely</span>
          </div>

          <div className="flex flex-col items-center rounded-lg border border-rose-400/65 bg-gradient-to-b from-[#7E2430] to-[#561720] px-2 py-1.5 text-center text-rose-50 shadow-[0_4px_12px_rgba(0,0,0,0.35)]">
            <span className="text-[11px] font-extrabold leading-tight">Call Bluff</span>
            <span className="text-[9px] text-rose-100/90">Flip latest batch</span>
          </div>
        </div>
      </div>
    </MiniArenaFrame>
  );
}

/**
 * Step 4: Calling Bluff — side-by-side visual comparison of BLUFF CAUGHT vs TRUE CLAIM.
 */
function Step4CallBluffVisual() {
  return (
    <MiniArenaFrame badge="Reveal · Claimed: 2 Queens">
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        {/* Outcome A: Bluff Caught */}
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-[#0C2118]/92 p-2 text-center sm:gap-2 sm:p-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase text-emerald-300 sm:px-2.5 sm:text-[10px]">
            <ShieldAlert className="h-3 w-3 shrink-0" />
            Bluff Caught!
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {STEP_4_BLUFF_CAUGHT.map((card) => {
              const matches = card.rank === 'Q';
              return (
                <div key={card.id} className="relative">
                  <PlayingCard
                    card={card}
                    study={APPROVED_TYPOGRAPHY_STUDY}
                    width={40}
                    revealed
                    interactive={false}
                  />
                  <span
                    className={[
                      'absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#0B1612] text-white shadow',
                      matches ? 'bg-emerald-500' : 'bg-rose-500',
                    ].join(' ')}
                  >
                    {matches ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-[10px] leading-snug text-text-secondary">
            <strong className="text-text-primary">J♦ ≠ Q</strong> · Claimant takes pile
          </p>
        </div>

        {/* Outcome B: True Claim */}
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-amber-400/45 bg-[#201910]/90 p-2 text-center sm:gap-2 sm:p-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase text-amber-300 sm:px-2.5 sm:text-[10px]">
            <Check className="h-3 w-3 shrink-0" />
            True Claim!
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {STEP_4_TRUE_CLAIM.map((card) => (
              <div key={card.id} className="relative">
                <PlayingCard
                  card={card}
                  study={APPROVED_TYPOGRAPHY_STUDY}
                  width={40}
                  revealed
                  interactive={false}
                />
                <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#0B1612] bg-emerald-500 text-white shadow">
                  <Check className="h-2.5 w-2.5" />
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] leading-snug text-text-secondary">
            <strong className="text-text-primary">All match Q</strong> · Challenger takes pile
          </p>
        </div>
      </div>
    </MiniArenaFrame>
  );
}

/**
 * Step 5: Final Claim & Winning (Option A) — 0 cards + 30s single-challenger window.
 */
function Step5FinalClaimVisual() {
  return (
    <MiniArenaFrame badge="Final Claim · 30s Window">
      <div className="flex flex-col items-center gap-2.5">
        {/* Top strip: Last card played + 30s ring */}
        <div className="flex w-full flex-wrap items-center justify-center gap-3 rounded-xl border border-gold/30 bg-[#0C1B15]/88 px-3 py-2">
          <div className="flex items-center gap-2">
            <PlayingCard
              card={STEP_5_FINAL_CARD}
              study={APPROVED_TYPOGRAPHY_STUDY}
              width={38}
              selected
              interactive={false}
            />
            <div className="leading-tight">
              <div className="text-[11px] font-bold text-gold">Last Card Played!</div>
              <div className="text-[10px] text-text-secondary">You now have 0 cards</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/15 px-2.5 py-1">
            <Clock className="h-3.5 w-3.5 text-gold" />
            <span className="text-[11px] font-extrabold text-gold">30s</span>
            <span className="text-[10px] text-text-primary">Next player decides</span>
          </div>
        </div>

        {/* Two outcomes */}
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2 rounded-lg border border-gold/55 bg-gradient-to-r from-[#233F2E] to-[#162C20] px-2.5 py-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold/25 text-gold">
              <Trophy className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[11px] font-extrabold text-gold">YOU WIN!</div>
              <div className="text-[10px] text-text-primary/90">
                They Pass, time out, or challenge a True Claim
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-rose-400/40 bg-[#271418]/90 px-2.5 py-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-rose-300">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[11px] font-extrabold text-rose-200">BLUFF CAUGHT</div>
              <div className="text-[10px] text-rose-100/80">
                You collect the pile &amp; challenger opens next
              </div>
            </div>
          </div>
        </div>
      </div>
    </MiniArenaFrame>
  );
}

/**
 * Annotated live-table snapshot illustration for each of the 5 How to Play steps.
 */
export function TutorialStepVisual({ step }: TutorialStepVisualProps) {
  switch (step) {
    case 0:
      return <Step1GoalVisual />;
    case 1:
      return <Step2OpeningVisual />;
    case 2:
      return <Step3TurnActionsVisual />;
    case 3:
      return <Step4CallBluffVisual />;
    case 4:
    default:
      return <Step5FinalClaimVisual />;
  }
}
