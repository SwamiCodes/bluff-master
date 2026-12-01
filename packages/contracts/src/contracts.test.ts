import { describe, expect, it } from 'vitest';
import {
  formatCardAccessibleName,
  formatRankQuantity,
  getDefaultDeckCount,
  getMaxPlayCount,
  PublicSeatViewSchema,
  RANKS,
  SUITS,
  GameCommandSchema,
} from './index.js';

describe('@free-arena/contracts', () => {
  it('defines 13 ranks and 4 suits (52 unique faces, no jokers)', () => {
    expect(RANKS).toHaveLength(13);
    expect(SUITS).toHaveLength(4);
    expect(RANKS.length * SUITS.length).toBe(52);
  });

  it('enforces approved deck defaults and 4/8 play limits', () => {
    expect(getDefaultDeckCount(2)).toBe(1);
    expect(getDefaultDeckCount(4)).toBe(1);
    expect(getDefaultDeckCount(5)).toBe(2);
    expect(getDefaultDeckCount(8)).toBe(2);
    expect(getMaxPlayCount(1)).toBe(4);
    expect(getMaxPlayCount(2)).toBe(8);
  });

  it('formats rank quantities and accessible card labels naturally', () => {
    expect(formatRankQuantity(1, 'K')).toBe('1 King');
    expect(formatRankQuantity(2, 'K')).toBe('2 Kings');
    expect(formatRankQuantity(1, 'A')).toBe('1 Ace');
    expect(formatRankQuantity(3, '10')).toBe('3 10s');
    expect(formatCardAccessibleName({ id: 'c1', rank: 'Q', suit: 'hearts' })).toBe(
      'Queen of Hearts',
    );
  });

  it('validates discriminated commands and strips unknown private fields from public seats', () => {
    const play = GameCommandSchema.parse({
      type: 'PLAY_CARDS',
      cardIds: ['card-1', 'card-2'],
      claimedRank: 'Q',
      actionId: 'act-1',
      expectedVersion: 3,
    });
    expect(play.type).toBe('PLAY_CARDS');

    const seat = PublicSeatViewSchema.parse({
      id: 'p2',
      name: 'Alex',
      seatIndex: 1,
      cardCount: 10,
      isLocal: false,
      isHost: false,
      isActiveTurn: false,
      isProvisionalWinner: false,
      connection: 'connected',
      // Simulate accidental private leak attempt: Zod strips unknown keys
      hand: [{ id: 'secret', rank: 'A', suit: 'spades' }],
    });
    expect('hand' in seat).toBe(false);
  });
});
