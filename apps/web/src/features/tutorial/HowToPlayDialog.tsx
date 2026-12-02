import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { VisibleCard } from '@free-arena/contracts';
import { GameButton, ModalSheet } from '../../components/ui';
import { APPROVED_TYPOGRAPHY_STUDY, CardBack, PlayingCard } from '../cards';

export interface HowToPlayDialogProps {
  open: boolean;
  onClose: () => void;
}

const STEP_CARDS: Record<number, readonly VisibleCard[]> = {
  0: [
    { id: 'tut-as', rank: 'A', suit: 'spades' },
    { id: 'tut-kc', rank: 'K', suit: 'clubs' },
    { id: 'tut-qh', rank: 'Q', suit: 'hearts' },
  ],
  1: [
    { id: 'tut-ks', rank: 'K', suit: 'spades' },
    { id: 'tut-kd', rank: 'K', suit: 'diamonds' },
  ],
  2: [
    { id: 'tut-qc', rank: 'Q', suit: 'clubs' },
    { id: 'tut-qd', rank: 'Q', suit: 'diamonds' },
  ],
  3: [
    { id: 'tut-10h', rank: '10', suit: 'hearts' },
    { id: 'tut-jd', rank: 'J', suit: 'diamonds' },
  ],
  4: [{ id: 'tut-ah', rank: 'A', suit: 'hearts' }],
};

const STEPS = [
  {
    title: '1. Goal of Bluff',
    body: 'Be the first player to empty your hand and survive the final claim challenge window. All cards are dealt evenly face-down — 1 deck (52 cards, max 4 per play) for 2–4 players, or 2 decks (104 cards, max 8 per play) for 5–8 players.',
  },
  {
    title: '2. Opening & Fixed Rank',
    body: 'The opening player selects cards from their hand and chooses any rank (A–K) to declare. For example, you may select two Kings and claim "2 Queens" — bluffing is legal! Once set, the rank stays locked for the entire round.',
  },
  {
    title: '3. Playing & Passing',
    body: 'On your turn during an active round, play 1–4 cards (or up to 8 with 2 decks) claiming the locked rank, Pass to transfer challenge rights to the next player, or Call Bluff on the latest claim. If every other player passes, the center pile is retired face-down and the latest claimant starts a fresh round.',
  },
  {
    title: '4. Calling Bluff',
    body: 'Only the current next eligible player may Call Bluff on the latest played batch. Only that latest batch is revealed. If every revealed card matches the declared rank (TRUE CLAIM!), the claimant wins the challenge, the challenger collects the entire center pile, and the claimant opens the next round. If any card differs (BLUFF CAUGHT!), the challenger wins, the claimant collects the pile, and the challenger opens the next round.',
  },
  {
    title: '5. Final Claim & Winning (Option A)',
    body: 'Emptying your hand makes you a provisional winner. Only the next eligible player may Call Bluff or Pass (30-second timer; timeout counts as Pass). If they Pass or challenge a truthful claim, you win! If they catch a bluff, you collect the pile and the challenger opens a fresh round.',
  },
] as const;

/**
 * Screen 17 — Optional 5-Step Illustrated How to Play (UI-UX.md §4.17, GAME-RULES.md).
 */
export function HowToPlayDialog({ open, onClose }: HowToPlayDialogProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step] ?? STEPS[0];
  const cards = STEP_CARDS[step] ?? [];

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      title="How to Play Bluff"
      description={`Step ${step + 1} of ${STEPS.length}`}
      onClose={handleClose}
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <GameButton
            variant="secondary"
            size="sm"
            disabled={step === 0}
            iconLeft={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              setStep((s) => Math.max(0, s - 1));
            }}
          >
            Previous
          </GameButton>
          {step < STEPS.length - 1 ? (
            <GameButton
              variant="primary"
              size="sm"
              iconRight={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setStep((s) => Math.min(STEPS.length - 1, s + 1));
              }}
            >
              Next
            </GameButton>
          ) : (
            <GameButton variant="primary" size="sm" onClick={handleClose}>
              Got it
            </GameButton>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        {/* Step progress dots */}
        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          {STEPS.map((_, idx) => (
            <span
              key={idx}
              className={[
                'h-1.5 rounded-full transition-all duration-200',
                idx === step
                  ? 'w-7 bg-gradient-to-r from-[#C29752] to-[#F0D69E]'
                  : idx < step
                    ? 'w-2 bg-gold/65'
                    : 'w-2 bg-gold/20',
              ].join(' ')}
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-2 rounded-[var(--radius-panel)] border-[3px] border-trim-dark bg-[radial-gradient(ellipse_at_center,#256F4C_0%,#144932_76%)] py-4 shadow-[inset_0_0_0_1.5px_rgba(229,197,139,0.55),inset_0_8px_24px_rgba(0,0,0,0.45)]">
          {cards.map((card) => (
            <PlayingCard
              key={card.id}
              card={card}
              study={APPROVED_TYPOGRAPHY_STUDY}
              width={66}
              interactive={false}
            />
          ))}
          {step === 2 ? <CardBack width={66} label="Face-down pile card" /> : null}
        </div>
        <div>
          <h3 className="text-base font-semibold text-gold">{current.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-secondary">{current.body}</p>
        </div>
      </div>
    </ModalSheet>
  );
}
