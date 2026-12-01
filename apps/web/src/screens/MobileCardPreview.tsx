import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RANKS, SUITS, type VisibleCard } from '@free-arena/contracts';
import { ArenaShell } from '../components/layout/ResponsiveShell';
import { CardCountBadge, GameButton, StatusPill } from '../components/ui';
import { FanRackPreview, type TypographyStudyId } from '../features/cards';

const REP_CARDS: readonly VisibleCard[] = [
  { id: 'rep-as', rank: 'A', suit: 'spades' },
  { id: 'rep-10h', rank: '10', suit: 'hearts' },
  { id: 'rep-kc', rank: 'K', suit: 'clubs' },
  { id: 'rep-qh', rank: 'Q', suit: 'hearts' },
  { id: 'rep-jd', rank: 'J', suit: 'diamonds' },
] as const;

function buildHand(size: number): VisibleCard[] {
  const deckCount = size > 52 ? 2 : 1;
  const result: VisibleCard[] = [...REP_CARDS];
  const usedFirstDeck = new Set(REP_CARDS.map((c) => `${c.suit}-${c.rank}`));

  for (let d = 0; d < deckCount; d += 1) {
    for (const rank of RANKS) {
      for (const suit of SUITS) {
        if (d === 0 && usedFirstDeck.has(`${suit}-${rank}`)) continue;
        result.push({ id: `m1-d${d + 1}-${suit}-${rank}`, rank, suit });
      }
    }
  }
  return result.slice(0, size);
}

/**
 * Dev-only full-viewport mobile landscape preview route (`/cards/mobile-preview`).
 * Uses real ArenaShell (100dvh × 100vw) + ResizeObserver so Playwright tests
 * measure actual browser viewport sizes (480x270 .. 932x430) with zero document scroll.
 */
export function MobileCardPreview() {
  const [params] = useSearchParams();
  const rawHand = Number(params.get('hand') ?? '13');
  const handSize = Number.isFinite(rawHand) && rawHand > 0 ? Math.min(104, rawHand) : 13;
  const rawStudy = params.get('study');
  const study: TypographyStudyId =
    rawStudy === 'optionB' || rawStudy === 'optionC' ? rawStudy : 'optionA';

  const cards = useMemo(() => buildHand(handSize), [handSize]);
  const [selectedIds, setSelectedIds] = useState<string[]>(['rep-10h', 'rep-kc']);
  const maxSelectable = handSize > 52 ? 8 : 4;

  const handleToggle = (cardId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= maxSelectable) return prev;
      return [...prev, cardId];
    });
  };

  return (
    <ArenaShell
      topBar={
        <>
          <div className="flex items-center gap-1.5">
            <StatusPill tone="mock">M1 Mobile Preview</StatusPill>
            <CardCountBadge count={cards.length} compact />
          </div>
          <div className="flex items-center gap-1.5">
            <StatusPill tone="gold">
              {selectedIds.length}/{maxSelectable} selected
            </StatusPill>
            <GameButton
              size="sm"
              variant="secondary"
              disabled={selectedIds.length === 0}
              onClick={() => {
                setSelectedIds([]);
              }}
              className="!min-h-[36px] !px-2.5 !py-1 !text-xs"
            >
              Clear
            </GameButton>
          </div>
        </>
      }
      bottomBar={null}
    >
      {(bounds) => (
        <div className="flex h-full w-full flex-col justify-between">
          {/* Compact emerald felt oval */}
          <div className="mx-auto flex w-[78%] min-h-0 flex-1 items-center justify-center rounded-[999px] border-2 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_76%)] px-4 py-1 text-center shadow-inner">
            <div className="flex flex-col items-center">
              <span className="tabular-nums text-xs font-semibold text-text-primary">
                {bounds.width} × {bounds.height} CSS px
              </span>
              <span className="text-[10px] text-text-secondary">
                {study} · {cards.length} cards
              </span>
            </div>
          </div>

          {/* Full-width measured curved fan rack */}
          <div className="w-full shrink-0 pt-1">
            <FanRackPreview
              cards={cards}
              selectedIds={selectedIds}
              onToggleCard={handleToggle}
              study={study}
              viewportWidth={bounds.width}
              viewportHeight={bounds.height}
            />
          </div>
        </div>
      )}
    </ArenaShell>
  );
}
