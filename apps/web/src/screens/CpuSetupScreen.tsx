import { useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import type { CpuDifficulty, DeckCount } from '@free-arena/contracts';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton, SegmentedControl, StatusPill, TextField } from '../components/ui';
import { useAppFlowStore } from '../stores/appFlowStore';

const DIFFICULTY_HINTS: Record<CpuDifficulty, string> = {
  easy: 'Relaxed pace with simple legal plays and occasional challenges.',
  medium: 'Balanced opponents tracking public claims and pile size.',
  hard: 'Sharper probability inference from public history only.',
};

/**
 * Screen 03 — CPU Setup (UI-UX.md §4.03, WIREFRAMES.md §3.03).
 */
export function CpuSetupScreen() {
  const navigate = useNavigate();
  const cpuConfig = useAppFlowStore((s) => s.cpuConfig);
  const updateCpuConfig = useAppFlowStore((s) => s.updateCpuConfig);
  const startCpuSession = useAppFlowStore((s) => s.startCpuSession);

  const [nicknameError, setNicknameError] = useState<string | null>(null);

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const trimmed = cpuConfig.nickname.trim();
    if (trimmed.length < 2) {
      setNicknameError('Enter at least 2 characters for your nickname.');
      return;
    }
    setNicknameError(null);
    updateCpuConfig({ nickname: trimmed });
    startCpuSession();
    void navigate('/play?mode=cpu');
  };

  return (
    <PortraitShell maxWidthClass="max-w-lg">
      <div data-testid="cpu-setup-screen" className="flex flex-col gap-5">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GameButton
              variant="icon"
              aria-label="Back to Home"
              onClick={() => {
                void navigate('/home');
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </GameButton>
            <h1 className="text-xl font-semibold text-text-primary">Practice Match</h1>
          </div>
          <StatusPill tone="mock">Mock CPU Prototype</StatusPill>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-[var(--radius-dialog)] border border-border-subtle bg-surface/75 p-5 shadow-[var(--shadow-dialog)]"
        >
          <TextField
            label="Your nickname"
            value={cpuConfig.nickname}
            onChange={(e) => {
              setNicknameError(null);
              updateCpuConfig({ nickname: e.target.value.slice(0, 20) });
            }}
            placeholder="Enter nickname"
            error={nicknameError}
            autoComplete="nickname"
          />

          <SegmentedControl
            label="Total players"
            value={String(cpuConfig.totalPlayers)}
            onChange={(val) => {
              const total = Number(val) as 2 | 3 | 4;
              updateCpuConfig({ totalPlayers: total });
            }}
            options={[
              { value: '2', label: '2', sublabel: '1 CPU' },
              { value: '3', label: '3', sublabel: '2 CPUs' },
              { value: '4', label: '4', sublabel: '3 CPUs' },
            ]}
          />

          <div className="flex flex-col gap-1">
            <SegmentedControl
              label="Difficulty"
              value={cpuConfig.difficulty}
              onChange={(val) => {
                updateCpuConfig({ difficulty: val });
              }}
              options={[
                { value: 'easy', label: 'Easy' },
                { value: 'medium', label: 'Medium' },
                { value: 'hard', label: 'Hard' },
              ]}
            />
            <p className="text-xs text-text-secondary">
              {DIFFICULTY_HINTS[cpuConfig.difficulty]}
            </p>
          </div>

          <SegmentedControl
            label="Deck"
            value={String(cpuConfig.deckCount)}
            onChange={(val) => {
              updateCpuConfig({ deckCount: Number(val) as DeckCount });
            }}
            options={[
              { value: '1', label: '1 Deck (52)', sublabel: 'Max 4 / play' },
              { value: '2', label: '2 Decks (104)', sublabel: 'Max 8 / play' },
            ]}
          />

          <div className="rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/60 px-3 py-2 text-xs text-text-secondary">
            30 seconds per turn · Fixed-rank Bluff · Simulated mock gameplay (M3 prototype)
          </div>

          <GameButton
            type="submit"
            variant="primary"
            iconLeft={<Play className="h-4 w-4" aria-hidden="true" />}
            className="mt-1 w-full"
          >
            Start Game
          </GameButton>
        </form>
      </div>
    </PortraitShell>
  );
}
