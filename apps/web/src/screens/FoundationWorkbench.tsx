import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, LogOut, Settings, ShieldAlert, Sparkles } from 'lucide-react';
import { formatRankQuantity } from '@free-arena/contracts';
import { ArenaShell, PortraitShell } from '../components/layout/ResponsiveShell';
import {
  CardCountBadge,
  GameButton,
  ModalSheet,
  PlayerAvatar,
  SegmentedControl,
  StatusPill,
  TextField,
  TurnTimer,
} from '../components/ui';
import { FIXTURE_LIST } from '../session/fixtures';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { ASSET_PATHS } from '../platform/assetPaths';

type ShellPreviewMode = 'workbench' | 'arena_shell';

/**
 * Milestone M0 — UI Foundation Workbench.
 * Demonstrates design tokens, responsive shells, reusable primitives,
 * settings defaults, and the deterministic MockSessionAdapter + fixture catalog.
 * Clearly labeled as MOCK / UI FOUNDATION; card artwork (M1) and full arena (M2) come next.
 */
export function FoundationWorkbench() {
  const [shellMode, setShellMode] = useState<ShellPreviewMode>('workbench');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nickname, setNickname] = useState('Player 1');
  const [roomCode, setRoomCode] = useState('A7K29X');
  const [deckChoice, setDeckChoice] = useState<'1' | '2'>('1');

  const fixtureId = useSessionStore((s) => s.fixtureId);
  const view = useSessionStore((s) => s.view);
  const lastEvent = useSessionStore((s) => s.lastEvent);
  const lastError = useSessionStore((s) => s.lastError);
  const pendingActionId = useSessionStore((s) => s.pendingActionId);
  const simulateRejection = useSessionStore((s) => s.simulateRejection);
  const selectFixture = useSessionStore((s) => s.selectFixture);
  const setSimulateRejection = useSessionStore((s) => s.setSimulateRejection);
  const submitCommand = useSessionStore((s) => s.submitCommand);

  const soundEffects = useSettingsStore((s) => s.soundEffects);
  const backgroundMusic = useSettingsStore((s) => s.backgroundMusic);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const setSoundEffects = useSettingsStore((s) => s.setSoundEffects);
  const setBackgroundMusic = useSettingsStore((s) => s.setBackgroundMusic);
  const setReducedMotion = useSettingsStore((s) => s.setReducedMotion);

  const roomCodeError =
    roomCode.trim().length > 0 && roomCode.trim().length !== 6
      ? 'Room code must be 6 characters'
      : null;

  const handleMockPass = () => {
    void submitCommand({
      type: 'PASS',
      actionId: `mock-pass-${Date.now()}`,
      expectedVersion: view.stateVersion,
    });
  };

  const handleMockChallenge = () => {
    void submitCommand({
      type: 'CALL_BLUFF',
      actionId: `mock-bluff-${Date.now()}`,
      expectedVersion: view.stateVersion,
    });
  };

  const settingsModal = (
    <ModalSheet
      open={settingsOpen}
      title="Settings"
      description="Approved defaults: Sound effects ON, Background music OFF."
      onClose={() => {
        setSettingsOpen(false);
      }}
      footer={
        <GameButton
          variant="primary"
          onClick={() => {
            setSettingsOpen(false);
          }}
        >
          Done
        </GameButton>
      }
    >
      <div className="flex flex-col gap-3">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Sound effects</div>
            <div className="text-xs text-text-secondary">Card taps, deals, and challenges</div>
          </div>
          <input
            type="checkbox"
            checked={soundEffects}
            onChange={(e) => {
              setSoundEffects(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Background music</div>
            <div className="text-xs text-text-secondary">Optional low-volume ambient loop</div>
          </div>
          <input
            type="checkbox"
            checked={backgroundMusic}
            onChange={(e) => {
              setBackgroundMusic(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Reduced motion</div>
            <div className="text-xs text-text-secondary">Use short fades instead of travel paths</div>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => {
              setReducedMotion(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>
      </div>
    </ModalSheet>
  );

  if (shellMode === 'arena_shell') {
    return (
      <>
        <ArenaShell
          topBar={
            <>
              <div className="flex items-center gap-2">
                <StatusPill tone="mock">{view.mockScenarioLabel ?? 'MOCK MODE'}</StatusPill>
                {view.roomCode ? (
                  <span className="font-mono text-xs font-semibold tracking-wider text-text-secondary">
                    Room {view.roomCode}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-text-secondary">Offline CPU Mock</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <GameButton
                  variant="icon"
                  aria-label="Open settings"
                  onClick={() => {
                    setSettingsOpen(true);
                  }}
                >
                  <Settings className="h-5 w-5" aria-hidden="true" />
                </GameButton>
                <GameButton
                  variant="icon"
                  aria-label="Exit arena shell preview"
                  onClick={() => {
                    setShellMode('workbench');
                  }}
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                </GameButton>
              </div>
            </>
          }
          bottomBar={
            <>
              <div className="flex items-center gap-2">
                <CardCountBadge count={view.localHand.length} label="Your hand" />
                {view.turnDeadline ? (
                  <TurnTimer
                    remainingMs={view.turnDeadline.remainingMs}
                    durationMs={view.turnDeadline.durationMs}
                    compact
                  />
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <GameButton
                  variant="challenge"
                  size="sm"
                  disabled={!view.legalActions.canCallBluff}
                  pending={pendingActionId !== null}
                  onClick={handleMockChallenge}
                >
                  Call Bluff
                </GameButton>
                <GameButton
                  variant="secondary"
                  size="sm"
                  disabled={!view.legalActions.canPass}
                  pending={pendingActionId !== null}
                  onClick={handleMockPass}
                >
                  Pass
                </GameButton>
              </div>
            </>
          }
        >
          {(bounds) => (
            <div className="flex w-full max-w-2xl flex-col items-center justify-center gap-3 rounded-[999px] border-4 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_72%)] px-8 py-6 text-center shadow-[var(--shadow-dialog)]">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <CardCountBadge count={view.pileCount} label="Pile" />
                {view.activeRank ? (
                  <StatusPill tone="gold">Rank: {view.activeRank}</StatusPill>
                ) : (
                  <StatusPill tone="neutral">Rank: Unset (Opening)</StatusPill>
                )}
              </div>
              <p className="text-sm font-semibold text-text-primary">{view.statusMessage}</p>
              <p className="tabular-nums text-xs text-text-secondary">
                Measured arena container: {bounds.width} × {bounds.height} CSS px (
                {bounds.isLandscape ? 'Landscape' : 'Portrait'})
              </p>
            </div>
          )}
        </ArenaShell>
        {settingsModal}
      </>
    );
  }

  return (
    <PortraitShell>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Free Arena — Bluff
            </h1>
            <StatusPill tone="mock">M0 · UI Foundation (Mock Data)</StatusPill>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Semantic design tokens, responsive shells, accessible primitives, and deterministic mock
            session fixtures. Card artwork (M1) and full landscape arena (M2) are gated next.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/arena"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-gold-highlight bg-gold px-4 py-2 text-[15px] font-semibold text-on-gold shadow-[var(--shadow-control)] hover:bg-gold-highlight"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>M2 Arena Workbench</span>
          </Link>
          <Link
            to="/cards"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-border-control bg-surface px-4 py-2 text-[15px] font-semibold text-text-primary shadow-[var(--shadow-control)] hover:bg-surface-raised"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>M1 Card Workbench</span>
          </Link>
          <GameButton
            variant="secondary"
            iconLeft={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              setShellMode('arena_shell');
            }}
          >
            Preview ArenaShell
          </GameButton>
          <GameButton
            variant="icon"
            aria-label="Open settings"
            onClick={() => {
              setSettingsOpen(true);
            }}
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
          </GameButton>
        </div>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Primitives: Buttons, Fields, Segmented */}
        <section className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4">
          <h2 className="text-base font-semibold text-text-primary">
            Controls &amp; Form Primitives
          </h2>

          <div className="flex flex-wrap gap-2">
            <GameButton variant="primary">
              {view.legalActions.lockedRank
                ? `Play ${formatRankQuantity(2, view.legalActions.lockedRank)}`
                : 'Play Cards'}
            </GameButton>
            <GameButton variant="challenge" iconLeft={<ShieldAlert className="h-4 w-4" />}>
              Call Bluff
            </GameButton>
            <GameButton variant="secondary">Pass</GameButton>
            <GameButton variant="secondary" pending>
              Pending
            </GameButton>
            <GameButton variant="secondary" disabled>
              Disabled
            </GameButton>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Nickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
              }}
              placeholder="Enter nickname"
              helperText="No account required"
            />
            <TextField
              label="Room code"
              value={roomCode}
              onChange={(e) => {
                setRoomCode(e.target.value.toUpperCase().slice(0, 6));
              }}
              placeholder="A7K29X"
              monospace
              error={roomCodeError}
              helperText="6-character private code"
            />
          </div>

          <SegmentedControl
            label="Deck configuration (Approved defaults)"
            value={deckChoice}
            onChange={setDeckChoice}
            options={[
              { value: '1', label: '1 Deck (52)', sublabel: 'Max 4 / play' },
              { value: '2', label: '2 Decks (104)', sublabel: 'Max 8 / play' },
            ]}
          />
        </section>

        {/* Primitives: Timer, Avatars, Counts, Status */}
        <section className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4">
          <h2 className="text-base font-semibold text-text-primary">
            Arena Status, Timer &amp; Seat Primitives
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <TurnTimer remainingMs={24_000} durationMs={30_000} label="Active turn" />
            <TurnTimer remainingMs={4_000} durationMs={30_000} label="Urgent" />
          </div>

          <div className="flex flex-wrap gap-2">
            {view.seats.slice(0, 4).map((seat) => (
              <PlayerAvatar
                key={seat.id}
                name={seat.name}
                cardCount={seat.cardCount}
                isActiveTurn={seat.isActiveTurn}
                isLocal={seat.isLocal}
                isHost={seat.isHost}
                isProvisionalWinner={seat.isProvisionalWinner}
                connection={seat.connection}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CardCountBadge count={view.pileCount} label="Pile" />
            <CardCountBadge count={view.retiredCount} label="Retired" />
            <StatusPill tone="success">Sound: {soundEffects ? 'ON' : 'OFF'}</StatusPill>
            <StatusPill tone="neutral">Music: {backgroundMusic ? 'ON' : 'OFF'}</StatusPill>
          </div>
        </section>
      </div>

      {/* Deterministic Mock Adapter & Fixture Catalog */}
      <section className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Mock Session Adapter &amp; Fixture Catalog ({FIXTURE_LIST.length} scenarios)
            </h2>
            <p className="text-xs text-text-secondary">
              Sanitized view contract (`isMock: true`). Local asset root: <code>{ASSET_PATHS.cardsBase}</code>
            </p>
          </div>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 text-xs font-medium text-text-secondary">
            <input
              type="checkbox"
              checked={simulateRejection}
              onChange={(e) => {
                setSimulateRejection(e.target.checked);
              }}
              className="h-4 w-4 accent-[var(--gold)]"
            />
            <span>Simulate command rejection</span>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {FIXTURE_LIST.map((fixture) => (
            <button
              key={fixture.id}
              type="button"
              onClick={() => {
                selectFixture(fixture.id);
              }}
              className={[
                'min-h-[44px] cursor-pointer rounded-[var(--radius-control)] border px-3 py-1.5 text-left text-xs font-medium transition-colors',
                fixture.id === fixtureId
                  ? 'border-gold bg-surface-raised text-gold'
                  : 'border-border-subtle bg-surface text-text-secondary hover:border-border-control hover:text-text-primary',
              ].join(' ')}
            >
              {fixture.title}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/70 p-3 sm:grid-cols-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-text-muted">
              Phase &amp; Version
            </div>
            <div className="mt-0.5 tabular-nums text-sm font-semibold text-text-primary">
              {view.phase} · v{view.stateVersion}
            </div>
            <div className="mt-1 text-xs text-text-secondary">{view.statusMessage}</div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-text-muted">
              Seats &amp; Local Hand
            </div>
            <div className="mt-0.5 tabular-nums text-sm font-semibold text-text-primary">
              {view.seats.length} seats · {view.localHand.length} local cards · {view.deckCount}{' '}
              {view.deckCount === 1 ? 'deck' : 'decks'}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Max play: {view.legalActions.maxPlayCount} · Locked rank:{' '}
              {view.legalActions.lockedRank ?? 'None'}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <GameButton
              variant="challenge"
              size="sm"
              disabled={!view.legalActions.canCallBluff}
              onClick={handleMockChallenge}
            >
              Test Call Bluff
            </GameButton>
            <GameButton
              variant="secondary"
              size="sm"
              disabled={!view.legalActions.canPass}
              onClick={handleMockPass}
            >
              Test Pass
            </GameButton>
          </div>
        </div>

        {lastError ? (
          <div className="mt-3">
            <StatusPill tone="danger">{lastError}</StatusPill>
          </div>
        ) : lastEvent ? (
          <div className="mt-3">
            <StatusPill tone="gold">
              Event {lastEvent.type} (v{lastEvent.stateVersion}): {lastEvent.summary}
            </StatusPill>
          </div>
        ) : null}
      </section>

      {settingsModal}
    </PortraitShell>
  );
}
