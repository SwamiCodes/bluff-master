import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { VisibleCard } from '@free-arena/contracts';
import { CardBack } from './CardBack';
import { PlayingCard } from './PlayingCard';
import type { TypographyStudyId } from './rankGlyphs';

export interface FanRackPreviewProps {
  cards: readonly VisibleCard[];
  selectedIds: readonly string[];
  onToggleCard: (cardId: string) => void;
  study: TypographyStudyId;
  showBacks?: boolean;
  /** Available width of the preview viewport container in CSS px */
  viewportWidth: number;
  /** Available height of the preview viewport container in CSS px */
  viewportHeight: number;
}

interface FanLayoutMetrics {
  cardWidth: number;
  cardHeight: number;
  spacing: number;
  maxAngle: number;
  arcDepth: number;
  lift: number;
  needsScroll: boolean;
  contentWidth: number;
  containerHeight: number;
}

const SWIPE_CANCEL_THRESHOLD_PX = 8;

/**
 * M1 visual-study curved fan geometry (CARD-DESIGN.md §9 & RESPONSIVE.md §6).
 * Enforces an exposed corner-index floor so large hands (26/52/104) flatten and
 * scroll horizontally instead of shrinking cards into unreadable strips.
 * Production arena layout solver belongs to Milestone M2.
 */
function computeM1FanMetrics(
  count: number,
  viewportWidth: number,
  viewportHeight: number,
): FanLayoutMetrics {
  const compactHeight = viewportHeight <= 330;
  const cardWidth =
    viewportHeight <= 290
      ? 48
      : compactHeight
        ? 54
        : viewportWidth >= 900
          ? 74
          : viewportWidth >= 700
            ? 64
            : 58;
  const cardHeight = Math.round((cardWidth * 7) / 5);
  const lift = compactHeight ? 14 : 20;

  // Exposed index floor (~36% of card width, min 21px so jumbo "10" + suit remain legible)
  const minExposedSpacing = Math.max(21, Math.round(cardWidth * 0.36));
  const preferredSpacing = Math.round(cardWidth * 0.72);
  const usableWidth = Math.max(240, viewportWidth - 36);

  let spacing = preferredSpacing;
  let needsScroll = false;

  if (count > 1) {
    const fitSpacing = Math.floor((usableWidth - cardWidth) / (count - 1));
    if (fitSpacing >= minExposedSpacing) {
      spacing = Math.min(preferredSpacing, fitSpacing);
      needsScroll = false;
    } else {
      spacing = minExposedSpacing;
      needsScroll = true;
    }
  }

  // Flatten arc as hand grows or scrolls
  const maxAngle =
    count <= 1 ? 0 : count <= 5 ? 9 : count <= 13 && !needsScroll ? 15 : needsScroll ? 4 : 10;
  const arcDepth =
    count <= 1 ? 0 : count <= 5 ? 8 : count <= 13 && !needsScroll ? 16 : needsScroll ? 4 : 10;

  const contentWidth =
    count <= 0 ? 0 : cardWidth + Math.max(0, count - 1) * spacing + 28;
  const containerHeight = cardHeight + lift + arcDepth + 20;

  return {
    cardWidth,
    cardHeight,
    spacing,
    maxAngle,
    arcDepth,
    lift,
    needsScroll,
    contentWidth,
    containerHeight,
  };
}

export function FanRackPreview({
  cards,
  selectedIds,
  onToggleCard,
  study,
  showBacks = false,
  viewportWidth,
  viewportHeight,
}: FanRackPreviewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pointerOriginRef = useRef<{ x: number; y: number; scrollLeft: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const metrics = useMemo(
    () => computeM1FanMetrics(cards.length, viewportWidth, viewportHeight),
    [cards.length, viewportWidth, viewportHeight],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    suppressNextClickRef.current = false;
    pointerOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: scrollRef.current?.scrollLeft ?? 0,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = pointerOriginRef.current;
    if (!origin) return;
    const dx = Math.abs(event.clientX - origin.x);
    const dy = Math.abs(event.clientY - origin.y);
    if (dx > SWIPE_CANCEL_THRESHOLD_PX || dy > SWIPE_CANCEL_THRESHOLD_PX) {
      suppressNextClickRef.current = true;
      // Support mouse-drag horizontal scrolling for desktop/emulator swipe testing
      if (event.buttons === 1 && scrollRef.current && metrics.needsScroll) {
        scrollRef.current.scrollLeft = origin.scrollLeft - (event.clientX - origin.x);
      }
    }
  };

  const handlePointerEnd = () => {
    pointerOriginRef.current = null;
  };

  const handleCardSelect = (cardId: string) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    onToggleCard(cardId);
  };

  if (cards.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center text-xs text-text-secondary">
        0 cards in hand
      </div>
    );
  }

  const n = cards.length;
  const innerWidth = Math.max(metrics.contentWidth, viewportWidth - 24);
  const startOffsetX = metrics.needsScroll
    ? 14
    : Math.max(14, Math.round((innerWidth - (metrics.cardWidth + (n - 1) * metrics.spacing)) / 2));

  return (
    <div className="flex w-full flex-col items-center">
      <div
        ref={scrollRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="hand-scroll relative w-full overflow-y-visible"
        style={{ height: `${metrics.containerHeight}px` }}
        data-testid="m1-fan-rack"
        data-needs-scroll={metrics.needsScroll ? 'true' : 'false'}
      >
        <div
          className="relative mx-auto"
          style={{
            width: `${innerWidth}px`,
            height: `${metrics.containerHeight}px`,
          }}
        >
          {cards.map((card, index) => {
            const t = n <= 1 ? 0 : (2 * index) / (n - 1) - 1;
            const angle = t * metrics.maxAngle;
            const isSelected = selectedSet.has(card.id);
            const offsetY = Math.round(metrics.arcDepth * t * t) - (isSelected ? metrics.lift : 0);
            const offsetX = startOffsetX + index * metrics.spacing;
            const topBase = metrics.lift + 6;

            return (
              <div
                key={card.id}
                style={{
                  position: 'absolute',
                  left: `${offsetX}px`,
                  top: `${topBase + offsetY}px`,
                  transform: `rotate(${angle.toFixed(2)}deg)`,
                  transformOrigin: '50% 88%',
                  zIndex: index + 1,
                  transition: 'top var(--duration-select) var(--ease-out)',
                }}
              >
                {showBacks ? (
                  <CardBack width={metrics.cardWidth} label={`Face-down card ${index + 1}`} />
                ) : (
                  <PlayingCard
                    card={card}
                    study={study}
                    width={metrics.cardWidth}
                    selected={isSelected}
                    onSelect={handleCardSelect}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {metrics.needsScroll ? (
        <div className="mt-0.5 text-[11px] font-medium text-text-secondary">
          ← Swipe horizontally to browse all {n} cards ({metrics.cardWidth}px width ·{' '}
          {metrics.spacing}px exposed index) →
        </div>
      ) : null}
    </div>
  );
}
