import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  PresentationCoordinator,
  audioService,
  MOTION_DURATIONS,
  type CoordinatorContext,
} from '../features/presentation';
import { AnimationWorkbench } from '../screens/AnimationWorkbench';
import { useSettingsStore } from '../stores/settingsStore';

function makeCtx(overrides: Partial<CoordinatorContext> = {}): CoordinatorContext {
  return {
    matchId: 'match-m4',
    localPlayerId: 'p1',
    deckCount: 1,
    reducedMotion: false,
    centerPile: { x: 320, y: 150 },
    localHand: { x: 320, y: 310 },
    seats: { p2: { x: 320, y: 40 }, p3: { x: 560, y: 120 } },
    seatOrder: [
      { id: 'p1', name: 'You', isLocal: true },
      { id: 'p2', name: 'Alex', isLocal: false },
      { id: 'p3', name: 'Sam', isLocal: false },
    ],
    ...overrides,
  };
}

describe('M4 Presentation Coordinator & Audio Service', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettingsStore.getState().resetDefaults();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deduplicates events, rejects stale versions/matches, and cancels cleanly on SNAPSHOT_RESTORED', () => {
    const coord = new PresentationCoordinator();
    const ctx = makeCtx();

    // First PLAY_ACCEPTED is accepted
    const accepted1 = coord.dispatchEvent(
      {
        matchId: 'match-m4',
        eventId: 'evt-1',
        stateVersion: 2,
        type: 'PLAY_ACCEPTED',
        actorId: 'p1',
        count: 2,
        claimedRank: 'K',
      },
      ctx,
    );
    expect(accepted1).toBe(true);
    expect(coord.getActiveEffects()).toHaveLength(1);

    // Duplicate eventId is ignored
    const dup = coord.dispatchEvent(
      {
        matchId: 'match-m4',
        eventId: 'evt-1',
        stateVersion: 2,
        type: 'PLAY_ACCEPTED',
        actorId: 'p1',
        count: 2,
        claimedRank: 'K',
      },
      ctx,
    );
    expect(dup).toBe(false);
    expect(coord.getActiveEffects()).toHaveLength(1);

    // Older stateVersion is rejected
    const staleVer = coord.dispatchEvent(
      {
        matchId: 'match-m4',
        eventId: 'evt-old',
        stateVersion: 1,
        type: 'PASS_ACCEPTED',
        actorId: 'p2',
      },
      ctx,
    );
    expect(staleVer).toBe(false);

    // Different matchId is rejected
    const wrongMatch = coord.dispatchEvent(
      {
        matchId: 'other-match',
        eventId: 'evt-2',
        stateVersion: 5,
        type: 'PASS_ACCEPTED',
        actorId: 'p2',
      },
      ctx,
    );
    expect(wrongMatch).toBe(false);

    // SNAPSHOT_RESTORED cancels active transient effects without replaying obsolete events
    const restored = coord.dispatchEvent(
      {
        matchId: 'match-m4',
        eventId: 'evt-snap',
        stateVersion: 6,
        type: 'SNAPSHOT_RESTORED',
      },
      ctx,
    );
    expect(restored).toBe(true);
    expect(coord.getActiveEffects()).toHaveLength(0);

    coord.dispose();
  });

  it('uses shortened durations in reduced-motion mode and cleans up timers on completion', () => {
    const coord = new PresentationCoordinator();
    const metrics: number[] = [];
    coord.subscribeMetrics((m) => metrics.push(m.plannedDurationMs));

    coord.dispatchEvent(
      {
        matchId: 'match-m4',
        eventId: 'evt-deal',
        stateVersion: 1,
        type: 'DEAL_ACCEPTED',
      },
      makeCtx({ reducedMotion: true }),
    );

    expect(coord.getActiveEffects()).toHaveLength(1);
    expect(coord.getActiveEffects()[0]?.durationMs).toBe(MOTION_DURATIONS.reducedSnap);

    vi.advanceTimersByTime(MOTION_DURATIONS.reducedSnap + 20);
    expect(coord.getActiveEffects()).toHaveLength(0);
    expect(metrics).toEqual([MOTION_DURATIONS.reducedSnap]);

    coord.dispose();
  });

  it('enforces audio mute settings immediately and keeps background music OFF by default', () => {
    expect(useSettingsStore.getState().soundEffects).toBe(true);
    expect(useSettingsStore.getState().backgroundMusic).toBe(false);

    useSettingsStore.getState().setSoundEffects(false);
    expect(audioService.play('select')).toBe(false);
    expect(audioService.play('victory')).toBe(false);

    // Vibration defaults to OFF
    expect(audioService.vibrate('select')).toBe(false);
  });

  it('renders dev AnimationWorkbench and replays shuffle, challenge reveal, and neutral end cleanly', () => {
    render(
      <MemoryRouter>
        <AnimationWorkbench />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('animation-workbench-bar')).toBeInTheDocument();
    expect(screen.getByTestId('game-arena')).toBeInTheDocument();

    // Trigger shuffle
    fireEvent.click(screen.getByTestId('replay-shuffle'));
    expect(screen.getByTestId('motion-shuffle')).toBeInTheDocument();

    // Trigger false challenge -> reveals authorized challenged batch only
    fireEvent.click(screen.getByTestId('replay-chal-false'));
    expect(screen.getByTestId('center-pile')).toHaveAttribute('data-challenge-reveal', 'true');
    expect(screen.getByText(/Bluff caught!/i)).toBeInTheDocument();

    // Trigger neutral termination -> no victory burst or trophy
    fireEvent.click(screen.getByTestId('replay-neutral'));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText(/Match ended — not enough players/i)).toBeInTheDocument();
    expect(screen.queryByTestId('motion-victory-burst')).toBeNull();
  }, 15_000);
});
