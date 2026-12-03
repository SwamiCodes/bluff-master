import {
  memo,
  useCallback,
  useMemo,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { VisibleCard } from '@free-arena/contracts';
import type { FanGeometry } from '../arena/layoutSolver';
import { audioService } from '../presentation/audioService';
import { APPROVED_TYPOGRAPHY_STUDY } from './deckRegistry';
import { PlayingCard } from './PlayingCard';

export interface FanHandProps {
  cards: readonly VisibleCard[];
  selectedIds: readonly string[];
  onToggleCard: (cardId: string) => void;
  geometry: FanGeometry;
  disabled?: boolean;
  emptyLabel?: string;
}

const SWIPE_CANCEL_THRESHOLD_PX = 8;

function areFanPropsEqual(prev: FanHandProps, next: FanHandProps): boolean {
  if (
    prev.disabled !== next.disabled ||
    prev.emptyLabel !== next.emptyLabel ||
    prev.selectedIds !== next.selectedIds ||
    prev.cards.length !== next.cards.length
  ) {
    return false;
  }

  const pg = prev.geometry;
  const ng = next.geometry;
  if (
    pg.cardWidth !== ng.cardWidth ||
    pg.cardHeight !== ng.cardHeight ||
    pg.spacing !== ng.spacing ||
    pg.maxAngle !== ng.maxAngle ||
    pg.arcDepth !== ng.arcDepth ||
    pg.lift !== ng.lift ||
    pg.needsScroll !== ng.needsScroll ||
    pg.contentWidth !== ng.contentWidth ||
    pg.rackHeight !== ng.rackHeight ||
    pg.availableWidth !== ng.availableWidth
  ) {
    return false;
  }

  if (prev.cards !== next.cards) {
    for (let i = 0; i < prev.cards.length; i += 1) {
      if (prev.cards[i]?.id !== next.cards[i]?.id) return false;
    }
  }

  return true;
}

/**
 * Production Adaptive Curved Fan Card Rack (CARD-DESIGN.md §9, RESPONSIVE.md §6).
 * - Uses approved Option A 52-card SVG deck.
 * - Preserves physical card IDs across sort, resize, and scroll.
 * - Enforces pointer swipe-vs-tap discrimination (8px threshold).
 * - Supports keyboard Left/Right focus navigation.
 * - Flattens arc and enables local horizontal scroll for large hands (up to 104 cards).
 * - Memoized with geometry/hand equality so countdown ticks never rerender playing cards.
 */
export const FanHand = memo(function FanHand({
  cards,
  selectedIds,
  onToggleCard,
  geometry,
  disabled = false,
  emptyLabel = 'No cards in hand',
}: FanHandProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pointerOriginRef = useRef<{ x: number; y: number; scrollLeft: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    suppressNextClickRef.current = false;
    pointerOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: scrollRef.current?.scrollLeft ?? 0,
    };
    window.addEventListener('pointerup', handlePointerEnd, { once: true });
    window.addEventListener('pointercancel', handlePointerEnd, { once: true });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = pointerOriginRef.current;
    if (!origin) return;
    const dx = Math.abs(event.clientX - origin.x);
    const dy = Math.abs(event.clientY - origin.y);
    if (dx > SWIPE_CANCEL_THRESHOLD_PX || dy > SWIPE_CANCEL_THRESHOLD_PX) {
      suppressNextClickRef.current = true;
      if (event.buttons === 1 && scrollRef.current && geometry.needsScroll) {
        scrollRef.current.scrollLeft = origin.scrollLeft - (event.clientX - origin.x);
      }
    }
  };

  const handlePointerEnd = () => {
    pointerOriginRef.current = null;
    if (suppressNextClickRef.current) {
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 0);
    }
  };

  const onToggleRef = useRef(onToggleCard);
  onToggleRef.current = onToggleCard;

  const selectedSetRef = useRef(selectedSet);
  selectedSetRef.current = selectedSet;

  const handleCardSelect = useCallback(
    (cardId: string) => {
      if (disabled) return;
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      const wasSelected = selectedSetRef.current.has(cardId);
      audioService.play(wasSelected ? 'deselect' : 'select');
      if (!wasSelected) {
        audioService.vibrate('select');
      }
      onToggleRef.current(cardId);
    },
    [disabled],
  );

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const nextIndex =
      event.key === 'ArrowRight'
        ? Math.min(cards.length - 1, index + 1)
        : Math.max(0, index - 1);
    const nextCard = cards[nextIndex];
    if (!nextCard || !scrollRef.current) return;
    const button = scrollRef.current.querySelector<HTMLButtonElement>(
      `[data-card-id="${CSS.escape(nextCard.id)}"]`,
    );
    button?.focus();
  };

  if (cards.length === 0) {
    return (
      <div
        data-testid="fan-hand"
        data-hand-count="0"
        data-needs-scroll="false"
        style={{ height: `${geometry.rackHeight}px` }}
        className="flex w-full items-center justify-center rounded-[var(--radius-panel)] border border-dashed border-border-subtle/70 bg-surface/35 px-4 text-center text-xs font-medium text-text-secondary"
      >
        {emptyLabel}
      </div>
    );
  }

  const n = cards.length;
  const innerWidth = Math.max(geometry.contentWidth, geometry.availableWidth);
  const totalSpanWidth = geometry.cardWidth + (n - 1) * geometry.spacing;
  const startOffsetX = geometry.needsScroll
    ? 22
    : Math.max(22, Math.round((innerWidth - totalSpanWidth) / 2));

  return (
    <div className="flex w-full flex-col items-center">
      <div
        ref={scrollRef}
        role="group"
        aria-label={`Your hand, ${n} ${n === 1 ? 'card' : 'cards'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="hand-scroll relative w-full"
        style={{ height: `${geometry.rackHeight}px` }}
        data-testid="fan-hand"
        data-hand-count={n}
        data-needs-scroll={geometry.needsScroll ? 'true' : 'false'}
      >
        <div
          className="relative mx-auto"
          style={{
            width: `${innerWidth}px`,
            height: `${geometry.rackHeight}px`,
          }}
        >
          {cards.map((card, index) => {
            const t = n <= 1 ? 0 : (2 * index) / (n - 1) - 1;
            const angle = t * geometry.maxAngle;
            const isSelected = selectedSet.has(card.id);
            const arcY = Math.round(geometry.arcDepth * t * t);
            const liftY = isSelected ? -geometry.lift : 0;
            const offsetX = startOffsetX + index * geometry.spacing;
            const topBase = geometry.lift + 2;

            return (
              <div
                key={card.id}
                onKeyDown={(e) => {
                  handleKeyDown(e, index);
                }}
                style={{
                  position: 'absolute',
                  left: `${offsetX}px`,
                  top: `${topBase + arcY}px`,
                  transform: `translate3d(0, ${liftY}px, 0) rotate(${angle.toFixed(2)}deg)`,
                  transformOrigin: '50% 88%',
                  zIndex: index + 1,
                  transition:
                    'transform var(--duration-select) var(--ease-out), left 160ms var(--ease-out)',
                }}
              >
                <PlayingCard
                  card={card}
                  study={APPROVED_TYPOGRAPHY_STUDY}
                  width={geometry.cardWidth}
                  selected={isSelected}
                  disabled={disabled}
                  onSelect={handleCardSelect}
                />
              </div>
            );
          })}
        </div>
      </div>

      {geometry.needsScroll ? (
        <div
          className="mt-0.5 text-[10px] font-medium tracking-wide text-text-secondary/90"
          aria-hidden="true"
        >
          ← Swipe to browse {n} cards →
        </div>
      ) : null}
    </div>
  );
}, areFanPropsEqual);
