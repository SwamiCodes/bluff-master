import type { AuthoritativeMatchState } from './types.js';

/**
 * Validates strict physical card conservation and ownership invariants after every transition.
 * Throws if any card is duplicated, lost, or simultaneously in multiple zones.
 */
export function assertCardConservation(state: AuthoritativeMatchState): void {
  const expectedTotal = state.deckCount * 52;
  const seen = new Set<string>();

  const register = (id: string, zone: string) => {
    if (seen.has(id)) {
      throw new Error(`Card conservation violation: duplicate physical card "${id}" in ${zone}`);
    }
    seen.add(id);
  };

  for (const seat of state.seats) {
    for (const card of seat.hand) {
      register(card.id, `seat:${seat.id}`);
    }
  }

  const pileIds = new Set<string>();
  for (const card of state.centerPile) {
    register(card.id, 'centerPile');
    pileIds.add(card.id);
  }

  for (const card of state.discardedCards) {
    register(card.id, 'discardedCards');
  }

  for (const card of state.retiredRemovalCards) {
    register(card.id, 'retiredRemovalCards');
  }

  if (seen.size !== expectedTotal) {
    throw new Error(
      `Card conservation violation: expected ${expectedTotal} physical cards, found ${seen.size}`,
    );
  }

  // Latest claimed batch must be a strict subset of centerPile (not an extra zone)
  if (state.latestClaim) {
    for (const card of state.latestClaim.batch) {
      if (!pileIds.has(card.id)) {
        throw new Error(
          `Card conservation violation: latestClaim batch card "${card.id}" missing from centerPile`,
        );
      }
    }
  }
}
