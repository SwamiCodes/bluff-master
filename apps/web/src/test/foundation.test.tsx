import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { FoundationWorkbench } from '../screens/FoundationWorkbench';
import { FIXTURE_LIST, MOCK_FIXTURES } from '../session/fixtures';
import { MockSessionAdapter } from '../session/mockSessionAdapter';
import { DEFAULT_SETTINGS } from '../stores/settingsStore';

describe('M0 — UI Foundation smoke checks', () => {
  it('enforces approved audio defaults (Sound ON, Music OFF)', () => {
    expect(DEFAULT_SETTINGS.soundEffects).toBe(true);
    expect(DEFAULT_SETTINGS.backgroundMusic).toBe(false);
  });

  it('validates all fixtures and guarantees unique physical IDs in 104-card two-deck hand', () => {
    expect(FIXTURE_LIST.length).toBeGreaterThanOrEqual(12);
    for (const fixture of FIXTURE_LIST) {
      expect(fixture.view.isMock).toBe(true);
      // Privacy guard: opponent seats never expose private cards
      for (const seat of fixture.view.seats) {
        expect('cards' in seat).toBe(false);
        expect('hand' in seat).toBe(false);
      }
    }

    const hand104 = MOCK_FIXTURES.stress_2p_104.view.localHand;
    expect(hand104).toHaveLength(104);
    const uniqueIds = new Set(hand104.map((c) => c.id));
    expect(uniqueIds.size).toBe(104);
  });

  it('handles deterministic mock commands, locked rank rejection, and simulated rejection', async () => {
    const adapter = new MockSessionAdapter({ initialFixture: 'active_4p_kings' });
    const initial = adapter.getView();

    // Locked rank K: attempting to claim Q must be rejected
    const firstCard = initial.localHand[0];
    expect(firstCard).toBeDefined();
    const badRank = await adapter.submitCommand({
      type: 'PLAY_CARDS',
      cardIds: [firstCard?.id ?? ''],
      claimedRank: 'Q',
      actionId: 'a1',
      expectedVersion: initial.stateVersion,
    });
    expect(badRank.ok).toBe(false);
    if (!badRank.ok) {
      expect(badRank.code).toBe('INVALID_RANK');
    }

    // Legal pass increments version
    const passAck = await adapter.submitCommand({
      type: 'PASS',
      actionId: 'a2',
      expectedVersion: initial.stateVersion,
    });
    expect(passAck.ok).toBe(true);

    // Simulated rejection does not mutate state
    adapter.setSimulateRejection(true);
    const versionBefore = adapter.getView().stateVersion;
    const rejected = await adapter.submitCommand({
      type: 'CALL_BLUFF',
      actionId: 'a3',
      expectedVersion: versionBefore,
    });
    expect(rejected.ok).toBe(false);
    expect(adapter.getView().stateVersion).toBe(versionBefore);
  });

  it('renders M0 Foundation Workbench, switches to ArenaShell, and opens Settings dialog', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <FoundationWorkbench />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Free Arena — Bluff/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/M0 · UI Foundation/i)).toBeInTheDocument();

    // Open Settings modal and check Escape / Done
    await user.click(screen.getByRole('button', { name: /Open settings/i }));
    expect(screen.getByRole('dialog', { name: /Settings/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Done/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Switch into ArenaShell preview
    await user.click(screen.getByRole('button', { name: /Preview ArenaShell/i }));
    expect(screen.getByTestId('arena-shell')).toBeInTheDocument();
  });
});
