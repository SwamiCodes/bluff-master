import { motion } from 'motion/react';
import { formatCardAccessibleName, type VisibleCard } from '@free-arena/contracts';
import { CardBackSvg } from './CardBackSvg';
import { CardFaceSvg } from './CardFaceSvg';
import type { TypographyStudyId } from './rankGlyphs';
import { useReducedMotionPreference } from '../../platform/useReducedMotion';

export interface CardFlipPreviewProps {
  card: VisibleCard;
  study?: TypographyStudyId;
  faceUp: boolean;
  onToggle: () => void;
  width?: number;
}

/**
 * Interactive 3D rotateY card flip transition using Motion for React (ANIMATIONS.md §8.2).
 * Uses clean fade/instant swap when reduced motion is enabled.
 */
export function CardFlipPreview({
  card,
  study = 'optionA',
  faceUp,
  onToggle,
  width = 96,
}: CardFlipPreviewProps) {
  const reducedMotion = useReducedMotionPreference();
  const height = Math.round((width * 7) / 5);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={faceUp}
      aria-label={
        faceUp
          ? `Flip ${formatCardAccessibleName(card)} face-down`
          : `Flip card face-up to reveal ${formatCardAccessibleName(card)}`
      }
      style={{ width: `${width}px`, height: `${height}px`, perspective: '700px' }}
      className="relative block shrink-0 cursor-pointer border-0 bg-transparent p-0 focus-visible:rounded-[6%]"
    >
      <motion.div
        animate={reducedMotion ? { rotateY: 0 } : { rotateY: faceUp ? 180 : 0 }}
        transition={
          reducedMotion ? { duration: 0.01 } : { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }
        }
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Back face */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            opacity: reducedMotion ? (faceUp ? 0 : 1) : 1,
          }}
          className="rounded-[5%] shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
        >
          <CardBackSvg />
        </div>

        {/* Front face */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            transform: reducedMotion ? 'none' : 'rotateY(180deg)',
            opacity: reducedMotion ? (faceUp ? 1 : 0) : 1,
          }}
          className="rounded-[5%] ring-1 ring-gold/60 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
        >
          <CardFaceSvg rank={card.rank} suit={card.suit} study={study} />
        </div>
      </motion.div>
    </button>
  );
}
