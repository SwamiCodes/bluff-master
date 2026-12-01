import { z } from 'zod';

export const RANKS = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const;

export const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'] as const;

export const RankSchema = z.enum(RANKS);
export type Rank = z.infer<typeof RankSchema>;

export const SuitSchema = z.enum(SUITS);
export type Suit = z.infer<typeof SuitSchema>;

/**
 * A visible card face authorized for the owning player or an explicitly revealed challenge batch.
 * `id` is an opaque physical card instance identifier, unique even across two-deck matches.
 */
export const VisibleCardSchema = z.object({
  id: z.string().min(1),
  rank: RankSchema,
  suit: SuitSchema,
});
export type VisibleCard = z.infer<typeof VisibleCardSchema>;

export const CardViewSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('face'),
    card: VisibleCardSchema,
  }),
  z.object({
    kind: z.literal('back'),
    key: z.string().min(1),
  }),
]);
export type CardView = z.infer<typeof CardViewSchema>;

export const DeckCountSchema = z.union([z.literal(1), z.literal(2)]);
export type DeckCount = z.infer<typeof DeckCountSchema>;

export function getMaxPlayCount(deckCount: DeckCount): 4 | 8 {
  return deckCount === 1 ? 4 : 8;
}

export function getDefaultDeckCount(playerCount: number): DeckCount {
  return playerCount >= 5 ? 2 : 1;
}

export const RANK_SINGULAR_LABELS: Record<Rank, string> = {
  A: 'Ace',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
};

export const RANK_PLURAL_LABELS: Record<Rank, string> = {
  A: 'Aces',
  '2': '2s',
  '3': '3s',
  '4': '4s',
  '5': '5s',
  '6': '6s',
  '7': '7s',
  '8': '8s',
  '9': '9s',
  '10': '10s',
  J: 'Jacks',
  Q: 'Queens',
  K: 'Kings',
};

export function formatRankQuantity(count: number, rank: Rank): string {
  const label = count === 1 ? RANK_SINGULAR_LABELS[rank] : RANK_PLURAL_LABELS[rank];
  return `${count} ${label}`;
}

export function formatCardAccessibleName(card: VisibleCard): string {
  const suitLabel = card.suit.charAt(0).toUpperCase() + card.suit.slice(1);
  return `${RANK_SINGULAR_LABELS[card.rank]} of ${suitLabel}`;
}
