import { memo, type CSSProperties } from 'react';
import { formatCardAccessibleName, type VisibleCard } from '@free-arena/contracts';
import { CardFaceSvg } from './CardFaceSvg';
import type { TypographyStudyId } from './rankGlyphs';

export type CardPresentationState =
  | 'normal'
  | 'hovered'
  | 'selected'
  | 'disabled'
  | 'revealed';

export interface PlayingCardProps {
  card: VisibleCard;
  study?: TypographyStudyId;
  width?: number;
  selected?: boolean;
  disabled?: boolean;
  revealed?: boolean;
  /** Forces visual hover preview in static state galleries */
  forceHover?: boolean;
  interactive?: boolean;
  onSelect?: (cardId: string) => void;
  style?: CSSProperties;
  className?: string;
}

/**
 * Authorized visible playing card component (CARD-DESIGN.md §8 & §13).
 * Maintains strict 5:7 aspect ratio, restrained gold selection outline + lift,
 * accessible rank/suit name, and non-color selection state.
 */
export const PlayingCard = memo(function PlayingCard({
  card,
  study = 'optionA',
  width = 80,
  selected = false,
  disabled = false,
  revealed = false,
  forceHover = false,
  interactive = true,
  onSelect,
  style,
  className = '',
}: PlayingCardProps) {
  const height = Math.round((width * 7) / 5);
  const accessibleName = `${formatCardAccessibleName(card)}${
    selected ? ', selected' : ''
  }${revealed ? ', revealed' : ''}`;

  const stateClasses = [
    'relative block shrink-0 select-none rounded-[5%] p-0 border-0 bg-transparent',
    'transition-[transform,box-shadow,opacity] duration-[var(--duration-select)] ease-[var(--ease-out)]',
    selected
      ? 'ring-2 ring-gold shadow-[var(--shadow-selection)]'
      : revealed
        ? 'ring-2 ring-gold-highlight/80 shadow-[0_6px_16px_rgba(0,0,0,0.45)]'
        : 'shadow-[0_2px_6px_rgba(0,0,0,0.34)]',
    forceHover && !selected && !disabled
      ? '-translate-y-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.42)] ring-1 ring-gold/60'
      : '',
    interactive && !disabled
      ? 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_6px_14px_rgba(0,0,0,0.42)] active:scale-[0.98]'
      : '',
    disabled ? 'cursor-not-allowed opacity-45 saturate-75' : '',
    className,
  ].join(' ');

  const dimensions: CSSProperties = {
    width: `${width}px`,
    height: `${height}px`,
    ...style,
  };

  const content = (
    <>
      <CardFaceSvg rank={card.rank} suit={card.suit} study={study} />
      {selected ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-on-gold shadow-sm"
        >
          ✓
        </span>
      ) : null}
    </>
  );

  if (!interactive) {
    return (
      <div
        role="img"
        aria-label={accessibleName}
        data-card-id={card.id}
        data-card-selected={selected ? 'true' : 'false'}
        style={dimensions}
        className={stateClasses}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      aria-label={accessibleName}
      data-card-id={card.id}
      data-card-selected={selected ? 'true' : 'false'}
      onClick={() => {
        if (!disabled && onSelect) {
          onSelect(card.id);
        }
      }}
      style={dimensions}
      className={stateClasses}
    >
      {content}
    </button>
  );
});
