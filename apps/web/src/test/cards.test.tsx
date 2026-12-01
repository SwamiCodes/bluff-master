import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  APPROVED_TYPOGRAPHY_STUDY,
  CARD_ASSET_REGISTRY,
  COURT_12,
  CardBack,
  CardFaceSvg,
  DECK_52,
  RANK_GLYPHS_BY_STUDY,
  STUDY_SAMPLE_RANKS,
  TYPOGRAPHY_STUDIES,
  createDeckInstances,
} from '../features/cards';
import { CardDesignWorkbench } from '../screens/CardDesignWorkbench';

describe('M1 — Complete 52-Card Deck, 12 Royal Courts & Workbench', () => {
  it('provides 3 distinct SVG path typography studies covering A, K, Q, J, 10, 3, 6, 9', () => {
    expect(TYPOGRAPHY_STUDIES).toHaveLength(3);
    expect(STUDY_SAMPLE_RANKS).toEqual(['A', 'K', 'Q', 'J', '10', '3', '6', '9']);
    expect(APPROVED_TYPOGRAPHY_STUDY).toBe('optionA');

    for (const study of TYPOGRAPHY_STUDIES) {
      const glyphMap = RANK_GLYPHS_BY_STUDY[study.id];
      for (const rank of STUDY_SAMPLE_RANKS) {
        expect(glyphMap[rank].strokes.length).toBeGreaterThan(0);
      }
    }
  });

  it('verifies all 52 canonical faces: exact pip counts (2-10), 4 Aces, 12 distinct suit-specific royal courts, zero <text>', () => {
    expect(DECK_52).toHaveLength(52);
    expect(COURT_12).toHaveLength(12);
    expect(Object.keys(CARD_ASSET_REGISTRY.faces)).toHaveLength(52);

    const seenCourtProps = new Set<string>();

    for (const face of DECK_52) {
      const { container, unmount } = render(
        <CardFaceSvg rank={face.rank} suit={face.suit} study={APPROVED_TYPOGRAPHY_STUDY} />,
      );

      // Pure SVG paths only (no system font <text>)
      expect(container.querySelector('text')).toBeNull();
      expect(container.querySelector(`[data-card-face="${face.rank}-${face.suit}"]`)).not.toBeNull();

      if (face.category === 'number') {
        const expectedCount = Number(face.rank);
        expect(container.querySelector(`[data-pip-count="${expectedCount}"]`)).not.toBeNull();
      } else if (face.category === 'court') {
        expect(
          container.querySelector(`[data-court-variant="${face.rank}-${face.suit}"]`),
        ).not.toBeNull();
        const propEl = container.querySelector('[data-royal-prop]');
        expect(propEl).not.toBeNull();
        const propName = propEl?.getAttribute('data-royal-prop');
        if (propName) seenCourtProps.add(`${face.rank}:${propName}`);
      } else {
        expect(container.querySelector(`[data-ace-artwork="${face.suit}"]`)).not.toBeNull();
      }

      unmount();
    }

    // All 12 royal illustrations have distinct rank+suit props
    expect(seenCourtProps.size).toBe(12);
  });

  it('creates 52 unique IDs for 1 deck and 104 unique IDs for 2 decks, with privacy-safe CardBack', () => {
    const oneDeck = createDeckInstances(1);
    expect(oneDeck).toHaveLength(52);
    expect(new Set(oneDeck.map((c) => c.id)).size).toBe(52);

    const twoDecks = createDeckInstances(2);
    expect(twoDecks).toHaveLength(104);
    expect(new Set(twoDecks.map((c) => c.id)).size).toBe(104);

    const { container: back } = render(<CardBack width={80} />);
    expect(back.querySelector('[data-card-back="free-arena-v1"]')).not.toBeNull();
    expect(back.querySelector('[data-card-face]')).toBeNull();
  });

  it(
    'renders Card Design Workbench with 12 royal courts, complete 52-card gallery, and interactive fan controls',
    async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/cards']}>
          <CardDesignWorkbench />
        </MemoryRouter>,
      );

      expect(screen.getByRole('heading', { name: /Card Design Workbench/i })).toBeInTheDocument();
      expect(screen.getByTestId('royal-courts-gallery')).toBeInTheDocument();
      expect(screen.getByTestId('full-52-deck-gallery')).toBeInTheDocument();

      // Verify all 52 faces are rendered inside the 52-card gallery
      const gallery = screen.getByTestId('full-52-deck-gallery');
      expect(gallery.querySelectorAll('[data-card-face]')).toHaveLength(52);
      expect(gallery.querySelectorAll('[data-card-back="free-arena-v1"]')).toHaveLength(1);

      // Switch hand size to 104 cards and verify local horizontal scrolling activates
      await user.click(screen.getByRole('radio', { name: '104' }));
      expect(screen.getByTestId('m1-fan-rack')).toHaveAttribute('data-needs-scroll', 'true');

      // Clear selection works cleanly
      await user.click(screen.getByRole('button', { name: /Clear/i }));
      expect(screen.getByText(/0 \/ 8 selected/i)).toBeInTheDocument();
    },
    20_000,
  );
});
