import {
  RANKS,
  SUITS,
  type DeckCount,
  type Rank,
  type Suit,
  type VisibleCard,
} from '@free-arena/contracts';
import { ASSET_PATHS, ASSET_VERSION } from '../../platform/assetPaths';
import type { TypographyStudyId } from './rankGlyphs';

/**
 * Approved final typography option locked at M1 visual approval.
 */
export const APPROVED_TYPOGRAPHY_STUDY: TypographyStudyId = 'optionA';

export interface CanonicalCardFace {
  key: `${Rank}-${Suit}`;
  rank: Rank;
  suit: Suit;
  category: 'ace' | 'number' | 'court';
  assetPath: string;
}

export const DECK_52: readonly CanonicalCardFace[] = SUITS.flatMap((suit) =>
  RANKS.map((rank): CanonicalCardFace => {
    const category =
      rank === 'A' ? 'ace' : rank === 'K' || rank === 'Q' || rank === 'J' ? 'court' : 'number';
    return {
      key: `${rank}-${suit}`,
      rank,
      suit,
      category,
      assetPath: `${ASSET_PATHS.cardsBase}/faces/${rank}-${suit}.svg`,
    };
  }),
);

export const COURT_12: readonly CanonicalCardFace[] = DECK_52.filter((c) => c.category === 'court');

export const CARD_ASSET_REGISTRY = {
  version: ASSET_VERSION,
  approvedTypography: APPROVED_TYPOGRAPHY_STUDY,
  viewBox: '0 0 150 210' as const,
  backAssetPath: ASSET_PATHS.cardBack,
  manifestPath: ASSET_PATHS.cardManifest,
  faces: Object.fromEntries(DECK_52.map((card) => [card.key, card])) as Record<
    `${Rank}-${Suit}`,
    CanonicalCardFace
  >,
} as const;

/**
 * Creates 52 (1-deck) or 104 (2-deck) physical card instances with unique opaque IDs.
 * Identical faces in two-deck games always have distinct physical IDs.
 */
export function createDeckInstances(
  deckCount: DeckCount,
  idPrefix = 'card',
): VisibleCard[] {
  const instances: VisibleCard[] = [];
  for (let deckIndex = 1; deckIndex <= deckCount; deckIndex += 1) {
    for (const face of DECK_52) {
      instances.push({
        id: `${idPrefix}-d${deckIndex}-${face.rank}-${face.suit}`,
        rank: face.rank,
        suit: face.suit,
      });
    }
  }
  return instances;
}
