import { RANKS, SUITS, type DeckCount, type VisibleCard } from '@free-arena/contracts';
import type { RandomSource } from './rng.js';

/**
 * Creates a standard 52-card (1 deck) or 104-card (2 decks) physical deck.
 * Zero jokers; every physical card has a unique immutable identifier even when
 * two decks contain identical rank/suit faces.
 */
export function createPhysicalDeck(deckCount: DeckCount, matchId: string): VisibleCard[] {
  const cards: VisibleCard[] = [];
  for (let d = 1; d <= deckCount; d += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          id: `${matchId}-d${d}-${rank}-${suit}`,
          rank,
          suit,
        });
      }
    }
  }
  return cards;
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array without mutating input.
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: RandomSource): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = rng.nextInt(i + 1);
    const tmp = copy[i];
    const swap = copy[j];
    if (tmp !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = tmp;
    }
  }
  return copy;
}
