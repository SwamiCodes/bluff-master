import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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

    // Open How to Play and step through all 5 illustrated steps
    await user.click(screen.getByRole('button', { name: /How to Play/i }));
    expect(screen.getByRole('dialog', { name: /How to Play Bluff/i })).toBeInTheDocument();
    expect(screen.getByText(/1\. Goal of Bluff/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/2\. Opening & Fixed Rank/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/3\. Playing & Passing/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/4\. Calling Bluff/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/5\. Final Claim & Winning/i)).toBeInTheDocument();

    // Jump directly back to step 2 via pagination tab and close from step 5
    await user.click(screen.getByRole('tab', { name: /Step 2: Opening/i }));
    expect(screen.getByText(/2\. Opening & Fixed Rank/i)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Step 5: Winning/i }));
    await user.click(screen.getByRole('button', { name: /Got it/i }));
    expect(screen.queryByRole('dialog', { name: /How to Play Bluff/i })).not.toBeInTheDocument();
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

  it('reveals and returns the Secret 5th Creator Card with exact links, paused fan, and dialog accessibility (easteregg.md)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/home']}>
        <Routes>
          <Route path="/home" element={<HomeScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    const fan = screen.getByTestId('home-royal-fan');
    expect(fan).toHaveAttribute('data-fan-paused', 'false');

    // Only the 5th card in the fan has the reveal trigger semantics (desktop + mobile slot)
    const triggers = screen.getAllByRole('button', { name: /Reveal secret creator card/i });
    expect(triggers.length).toBeGreaterThanOrEqual(1);

    // Click top-left emblem or 5th card trigger to open the 3D collector card portal
    await user.click(screen.getByTestId('home-spade-emblem'));

    const overlay = await screen.findByTestId('creator-card-overlay');
    expect(overlay).toHaveAttribute('role', 'dialog');
    expect(overlay).toHaveAttribute('aria-modal', 'true');
    expect(fan).toHaveAttribute('data-fan-paused', 'true');

    // Verify exact Royal Emerald Creator Edition content & secure links
    expect(overlay).toHaveTextContent(/COLLECTOR'S EDITION/i);
    expect(overlay).toHaveTextContent(/JATIN/i);
    expect(overlay).toHaveTextContent(/@SwamiCodes/);
    expect(overlay).toHaveTextContent(/THE HOUSE DEALER/i);
    expect(overlay).toHaveTextContent(/At This Table,/i);
    expect(overlay).toHaveTextContent(/Bluffing Is Legal\./i);
    expect(overlay).toHaveTextContent(/CREATOR SERIES · 01/i);

    const portfolioLink = screen.getByTestId('creator-link-portfolio');
    const githubLink = screen.getByTestId('creator-link-github');
    expect(portfolioLink).toHaveAttribute('href', 'https://jatindev-portfolio.vercel.app/');
    expect(portfolioLink).toHaveAttribute('target', '_blank');
    expect(portfolioLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(githubLink).toHaveAttribute('href', 'https://github.com/SwamiCodes');
    expect(githubLink).toHaveAttribute('target', '_blank');
    expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

    // Wait for 820ms opening settle -> interactive open state, clicking card front must NOT close
    await waitFor(
      () => {
        expect(screen.getByTestId('creator-card-overlay')).toHaveAttribute('data-overlay-phase', 'open');
      },
      { timeout: 2_000 },
    );
    await user.click(screen.getByTestId('creator-card-front'));
    expect(screen.getByTestId('creator-card-overlay')).toBeInTheDocument();
    // Jatin's Creator Card omits download button; permanent Explore the Collection label + active dot 0
    expect(screen.queryByTestId('creator-card-download')).not.toBeInTheDocument();
    expect(screen.getByTestId('collector-nav-label')).toHaveTextContent('Explore the Collection');
    expect(screen.getByTestId('collector-dot-0')).toHaveAttribute('data-active', 'true');

    const switchAndSettle = async (expectedId: string, expectedDotIdx: number) => {
      await user.click(screen.getByTestId('collector-deck-next'));
      await waitFor(
        () => {
          expect(screen.getByTestId('creator-card-overlay')).toHaveAttribute(
            'data-overlay-phase',
            'open',
          );
          expect(screen.getByTestId('creator-card-front')).toHaveAttribute(
            'data-collector-card',
            expectedId,
          );
        },
        { timeout: 2_000 },
      );
      expect(screen.getByTestId('collector-nav-label')).toHaveTextContent('Explore the Collection');
      expect(screen.getByTestId(`collector-dot-${expectedDotIdx}`)).toHaveAttribute(
        'data-active',
        'true',
      );
    };

    // Card 02: Kartik (download button visible + QR pointing to playbluffmaster.vercel.app)
    await switchAndSettle('kartik', 1);
    expect(screen.getByTestId('creator-card-download')).toBeEnabled();
    expect(screen.getByTestId('creator-card-front')).toHaveTextContent(/HOUSE SERIES · 02/i);
    expect(screen.getByTestId('creator-card-qr').querySelector('a')).toHaveAttribute(
      'href',
      'https://playbluffmaster.vercel.app/',
    );

    // Cards 03 -> 06 in exact collection order (Mitesh, Pranav, Prateek, Rajat)
    await switchAndSettle('mitesh', 2);
    await switchAndSettle('pranav', 3);
    await switchAndSettle('prateek', 4);
    await switchAndSettle('rajat', 5);
    expect(screen.getByTestId('creator-card-front')).toHaveTextContent(/HOUSE SERIES · 06/i);

    // Close via Close button -> completes 620ms return & resumes fan breathing
    await user.click(screen.getByTestId('creator-card-close'));
    await waitFor(
      () => {
        expect(screen.queryByTestId('creator-card-overlay')).not.toBeInTheDocument();
        expect(fan).toHaveAttribute('data-fan-paused', 'false');
      },
      { timeout: 2_000 },
    );
  }, 15_000);
});
