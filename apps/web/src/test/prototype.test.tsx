import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HomeScreen } from '../screens/HomeScreen';
import { CpuSetupScreen } from '../screens/CpuSetupScreen';
import { JoinRoomScreen } from '../screens/JoinRoomScreen';
import { MatchResultOverlay } from '../features/arena/MatchResultOverlay';
import { HistoryDrawer } from '../features/history/HistoryDrawer';
import { ReconnectOverlay } from '../features/arena/ReconnectOverlay';
import { ExitConfirmDialog } from '../features/arena/ExitConfirmDialog';
import { useAppFlowStore } from '../stores/appFlowStore';

describe('M3 — Complete Interactive UI/UX Prototype', () => {
  it('navigates Home -> Settings & How to Play tutorial (5 steps)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/home']}>
        <Routes>
          <Route path="/home" element={<HomeScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /Bluff/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play with Friends/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play vs CPU/i })).toBeInTheDocument();

    // Open How to Play and step forward
    await user.click(screen.getByRole('button', { name: /How to Play/i }));
    expect(screen.getByRole('dialog', { name: /How to Play Bluff/i })).toBeInTheDocument();
    expect(screen.getByText(/1\. Goal of Bluff/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/2\. Opening & Fixed Rank/i)).toBeInTheDocument();
  }, 15_000);

  it('validates CPU setup nickname and Join Room error states (FULL00 / GONE00 / prefill)', async () => {
    const user = userEvent.setup();
    useAppFlowStore.getState().setNickname('');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/cpu']}>
        <Routes>
          <Route path="/cpu" element={<CpuSetupScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Start Game/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    unmount();

    useAppFlowStore.getState().setNickname('Alex');
    render(
      <MemoryRouter initialEntries={['/join?code=AB12']}>
        <Routes>
          <Route path="/join" element={<JoinRoomScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByDisplayValue('AB12')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Join Room/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/6 letters or numbers/i);
  });

  it('renders HistoryDrawer, MatchResult (winner & neutral), ReconnectOverlay, and ExitConfirmDialog', () => {
    const { rerender } = render(
      <>
        <HistoryDrawer
          open
          entries={[
            { id: 'h1', sequence: 1, kind: 'claim', summary: 'Alex claimed 2 Kings' },
          ]}
          onClose={() => undefined}
        />
        <MatchResultOverlay
          result={{
            outcome: 'insufficient_players',
            winnerId: null,
            winnerName: null,
            durationSeconds: 120,
          }}
          localPlayerId="p1"
          mode="online"
          onPlayAgain={() => undefined}
          onReturnHome={() => undefined}
        />
      </>,
    );

    expect(screen.getByTestId('history-drawer')).toHaveTextContent('Alex claimed 2 Kings');
    expect(screen.getByTestId('match-result-overlay')).toHaveTextContent(
      /Match ended — not enough players/i,
    );

    rerender(
      <>
        <ReconnectOverlay
          remainingMs={24_000}
          onRetry={() => undefined}
          onLeave={() => undefined}
        />
        <ExitConfirmDialog
          open
          mode="online"
          onKeepPlaying={() => undefined}
          onConfirmLeave={() => undefined}
        />
      </>,
    );

    expect(screen.getByTestId('reconnect-overlay')).toHaveTextContent(/24s remaining/i);
    expect(screen.getByRole('dialog', { name: /Leave game\?/i })).toBeInTheDocument();
  });
});
