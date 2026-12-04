import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { GameButton, ModalSheet } from '../../components/ui';
import { TutorialStepVisual } from './TutorialStepVisual';

export interface HowToPlayDialogProps {
  open: boolean;
  onClose: () => void;
}

interface TutorialStepContent {
  readonly title: string;
  readonly shortLabel: string;
  readonly points: readonly { readonly lead: string; readonly detail: string }[];
  readonly tip: string;
}

const STEPS = [
  {
    title: '1. Goal of Bluff',
    shortLabel: 'Goal',
    points: [
      {
        lead: 'Empty your hand first:',
        detail: 'Get down to 0 cards and survive the final claim challenge window to win.',
      },
      {
        lead: '2–4 Players:',
        detail: '1 Deck (52 cards) dealt evenly — play up to 4 cards per turn.',
      },
      {
        lead: '5–8 Players:',
        detail: '2 Decks (104 cards) dealt evenly — play up to 8 cards per turn.',
      },
    ],
    tip: 'Every card goes down face-down — opponents only hear what you claim!',
  },
  {
    title: '2. Opening & Fixed Rank',
    shortLabel: 'Opening',
    points: [
      {
        lead: 'Select & declare:',
        detail: 'Pick cards from your hand and declare any rank (A–K) to start the round.',
      },
      {
        lead: 'Bluffing is legal:',
        detail: 'You can drop two Kings face-down and confidently claim "2 Queens".',
      },
      {
        lead: 'Locked for the round:',
        detail: 'Once declared, that rank stays locked until the pile clears or a bluff is called.',
      },
    ],
    tip: 'Mix honest openings with bold bluffs so the table cannot read your pattern.',
  },
  {
    title: '3. Playing & Passing',
    shortLabel: 'Turns',
    points: [
      {
        lead: 'Play:',
        detail: 'Place 1–4 cards (or up to 8 with 2 decks) face-down claiming the locked rank.',
      },
      {
        lead: 'Pass:',
        detail: 'Skip your turn safely — challenge rights transfer to the next player.',
      },
      {
        lead: 'Everyone passes:',
        detail: 'The center pile clears face-down and the latest claimant opens a fresh round.',
      },
    ],
    tip: 'Passing is smart when the center pile gets huge and you do not want to risk picking it up.',
  },
  {
    title: '4. Calling Bluff',
    shortLabel: 'Call Bluff',
    points: [
      {
        lead: 'Latest batch only:',
        detail: 'Only the next eligible player may Call Bluff — only the most recent play flips face-up.',
      },
      {
        lead: 'Bluff Caught (any card differs):',
        detail: 'The claimant collects the entire center pile, and the challenger opens next.',
      },
      {
        lead: 'True Claim (all cards match):',
        detail: 'The challenger collects the entire center pile, and the claimant opens next.',
      },
    ],
    tip: 'Track how many cards of the locked rank were claimed — over 4 in 1-deck means someone is bluffing!',
  },
  {
    title: '5. Final Claim & Winning (Option A)',
    shortLabel: 'Winning',
    points: [
      {
        lead: '30-second challenge window:',
        detail: 'Emptying your hand makes you provisional winner while the next eligible player decides.',
      },
      {
        lead: 'Timeout = Pass:',
        detail: 'If the 30-second timer expires, it automatically counts as a Pass.',
      },
      {
        lead: 'Survive to win:',
        detail: 'Pass or a failed challenge crowns you winner! If caught bluffing, you take the pile and play continues.',
      },
    ],
    tip: 'Keep a genuine matching card for your final play so even a Call Bluff hands you the trophy.',
  },
] as const satisfies readonly [TutorialStepContent, ...TutorialStepContent[]];

/**
 * Screen 17 — Optional 5-Step Illustrated How to Play (UI-UX.md §4.17, GAME-RULES.md).
 */
export function HowToPlayDialog({ open, onClose }: HowToPlayDialogProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const prefersReducedMotion = useReducedMotion();
  const current = STEPS[step] ?? STEPS[0];

  const handleClose = useCallback(() => {
    setStep(0);
    setDirection(1);
    onClose();
  }, [onClose]);

  const goToStep = useCallback((target: number) => {
    setStep((prev) => {
      const clamped = Math.max(0, Math.min(STEPS.length - 1, target));
      if (clamped !== prev) {
        setDirection(clamped > prev ? 1 : -1);
      }
      return clamped;
    });
  }, []);

  const goPrev = useCallback(() => {
    setStep((prev) => {
      if (prev <= 0) return 0;
      setDirection(-1);
      return prev - 1;
    });
  }, []);

  const goNext = useCallback(() => {
    setStep((prev) => {
      if (prev >= STEPS.length - 1) return STEPS.length - 1;
      setDirection(1);
      return prev + 1;
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, goNext, goPrev]);

  return (
    <ModalSheet
      open={open}
      title="How to Play Bluff"
      description={`Step ${step + 1} of ${STEPS.length} · ${current.shortLabel}`}
      onClose={handleClose}
      maxWidthClass="max-w-xl [@media(max-height:480px)_and_(min-width:640px)]:max-w-3xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <GameButton
            variant="secondary"
            size="sm"
            disabled={step === 0}
            iconLeft={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={goPrev}
          >
            Previous
          </GameButton>

          {/* Clickable step pagination dots */}
          <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Tutorial steps">
            {STEPS.map((item, idx) => {
              const active = idx === step;
              return (
                <button
                  key={item.title}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Step ${idx + 1}: ${item.shortLabel}`}
                  onClick={() => {
                    goToStep(idx);
                  }}
                  className={[
                    'flex h-6 items-center justify-center px-0.5 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 rounded-full',
                    active ? 'cursor-default' : 'cursor-pointer hover:opacity-100',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'h-1.5 rounded-full transition-all duration-200',
                      active
                        ? 'w-6 bg-gradient-to-r from-[#C29752] to-[#F0D69E]'
                        : idx < step
                          ? 'w-2 bg-gold/65'
                          : 'w-2 bg-gold/25',
                    ].join(' ')}
                  />
                </button>
              );
            })}
          </div>

          {step < STEPS.length - 1 ? (
            <GameButton
              variant="primary"
              size="sm"
              iconRight={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
              onClick={goNext}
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
      <motion.div
        key={step}
        initial={prefersReducedMotion ? false : { opacity: 0, x: direction * 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-3 [@media(max-height:480px)_and_(min-width:640px)]:grid [@media(max-height:480px)_and_(min-width:640px)]:grid-cols-[1.08fr_1fr] [@media(max-height:480px)_and_(min-width:640px)]:items-center [@media(max-height:480px)_and_(min-width:640px)]:gap-4"
      >
        <TutorialStepVisual step={step} />

        <div className="flex flex-col gap-2">
          <h3 className="text-base font-semibold tracking-tight text-gold">{current.title}</h3>

          <ul className="flex flex-col gap-1.5 text-sm leading-snug text-text-secondary">
            {current.points.map((point) => (
              <li key={point.lead} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold/85"
                />
                <span>
                  <strong className="font-semibold text-text-primary">{point.lead}</strong>{' '}
                  {point.detail}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-0.5 flex items-start gap-2 rounded-xl border border-gold/25 bg-[#12241C]/80 px-3 py-2 text-xs leading-relaxed text-text-secondary">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-gold">Tip:</strong> {current.tip}
            </span>
          </div>
        </div>
      </motion.div>
    </ModalSheet>
  );
}
