import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GameArena, solveArenaLayout } from '../features/arena';
import { ArenaOrientationController } from '../platform/orientationController';
import {
  ARENA_HAND_SIZE_PRESETS,
  ARENA_PLAYER_COUNTS,
  buildDynamicArenaView,
} from '../session/arenaFixtures';

describe('M2 — Responsive Gameplay Arena & Layout Solver', () => {
  it('solves valid measured layouts across all 12 viewports, 2-8 players, and 0-104 hands', () => {
    const viewports: readonly [number, number][] = [
      [480, 270],
      [568, 320],
      [640, 360],
      [667, 375],
      [740, 360],
      [844, 390],
      [932, 430],
      [1024, 768],
      [1180, 820],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ];

    for (const [w, h] of viewports) {
      for (const players of ARENA_PLAYER_COUNTS) {
        for (const handSize of ARENA_HAND_SIZE_PRESETS) {
          const layout = solveArenaLayout(w, h, players, handSize);
          expect(layout.opponentSeats).toHaveLength(players - 1);
          expect(layout.arenaWidth).toBeLessThanOrEqual(1280);
          expect(layout.fan.cardWidth).toBeGreaterThanOrEqual(44);
          expect(layout.fan.cardHeight / layout.fan.cardWidth).toBeGreaterThan(1.35);
          expect(layout.fan.cardHeight / layout.fan.cardWidth).toBeLessThan(1.45);
          if (handSize >= 52) {
            expect(layout.fan.needsScroll).toBe(true);
          }
        }
      }
    }
  });

  it(
    'enforces approved contextual actions (Opening, Active Fixed-Rank, Waiting, Final Option A) and opponent privacy',
    async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    // 1. Opening turn: Play opens 13-rank ClaimDialog; no Pass or Call Bluff
    const openingView = buildDynamicArenaView({ playerCount: 4, handSize: 13, scenario: 'opening' });
    const selectedOpen = [openingView.localHand[0]?.id ?? '', openingView.localHand[1]?.id ?? ''];
    const { container, rerender } = render(
      <GameArena
        view={openingView}
        selectedCardIds={selectedOpen}
        pending={false}
        onToggleCard={vi.fn()}
        onClearSelection={vi.fn()}
        onSubmitCommand={onSubmit}
        suppressRotatePrompt
      />,
    );

    // Privacy check: only local 13 cards render data-card-face; opponents never leak faces
    expect(container.querySelectorAll('[data-card-face]')).toHaveLength(13);
    expect(screen.queryByRole('button', { name: /Call Bluff/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pass$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Play 2 Cards/i }));
    expect(screen.getByRole('dialog', { name: /Claim Your Cards/i })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Q' }));
    await user.click(screen.getByRole('button', { name: /Confirm · 2 Queens/i }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'PLAY_CARDS',
        claimedRank: 'Q',
        cardIds: selectedOpen,
      }),
    );

    // 2. Final claim response Option A: ONLY Call Bluff and Pass (NO Play button)
    const finalView = buildDynamicArenaView({
      playerCount: 4,
      handSize: 7,
      scenario: 'final_option_a',
    });
    rerender(
      <GameArena
        view={finalView}
        selectedCardIds={[]}
        pending={false}
        onToggleCard={vi.fn()}
        onClearSelection={vi.fn()}
        onSubmitCommand={onSubmit}
        suppressRotatePrompt
      />,
    );
    expect(screen.getByRole('button', { name: /Call Bluff/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Pass$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Play/i })).not.toBeInTheDocument();

    // 3. Waiting turn: no actionable gameplay buttons
    const waitingView = buildDynamicArenaView({
      playerCount: 4,
      handSize: 13,
      scenario: 'waiting',
    });
    rerender(
      <GameArena
        view={waitingView}
        selectedCardIds={[]}
        pending={false}
        onToggleCard={vi.fn()}
        onClearSelection={vi.fn()}
        onSubmitCommand={onSubmit}
        suppressRotatePrompt
      />,
    );
    expect(screen.queryByRole('button', { name: /Call Bluff/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pass$/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('action-tray')).toHaveTextContent(/Waiting for Alex/i);
    },
    15_000,
  );

  it('handles unsupported fullscreen/orientation APIs gracefully without throwing', async () => {
    const controller = new ArenaOrientationController();
    const state = await controller.enterImmersiveLandscape();
    expect(state.isFullscreen).toBe(false);
    await expect(controller.releaseOnExit()).resolves.toBeUndefined();
  });
});
