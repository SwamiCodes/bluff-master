import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, SlidersHorizontal, X } from 'lucide-react';
import type { GameCommand } from '@free-arena/contracts';
import { GameButton, StatusPill } from '../components/ui';
import { GameArena } from '../features/arena';
import {
  ARENA_HAND_SIZE_PRESETS,
  ARENA_PLAYER_COUNTS,
  buildDynamicArenaView,
  type ArenaScenarioId,
} from '../session/arenaFixtures';
import { MockSessionAdapter } from '../session/mockSessionAdapter';

const SCENARIO_OPTIONS: readonly { id: ArenaScenarioId; label: string }[] = [
  { id: 'opening', label: 'Opening Round' },
  { id: 'active', label: 'Active Fixed Rank' },
  { id: 'waiting', label: 'Opponent Turn' },
  { id: 'final_option_a', label: 'Final Claim (Option A)' },
  { id: 'reveal_false', label: 'Challenge Reveal' },
  { id: 'large_pile', label: 'Large Pile (42)' },
  { id: 'long_names', label: 'Long Nicknames' },
  { id: 'reconnecting', label: 'Reconnecting' },
];

/**
 * Development-only M2 Arena Review Workbench (`/arena`).
 * Keeps review controls in a separate collapsible drawer so the gameplay surface
 * remains pure and unobstructed, plus links directly to `/arena/live`.
 */
export function ArenaWorkbench() {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [handSize, setHandSize] = useState<number>(13);
  const [scenario, setScenario] = useState<ArenaScenarioId>('active');
  const [simulateReject, setSimulateReject] = useState(false);

  const adapter = useMemo(() => new MockSessionAdapter(), []);
  const generatedView = useMemo(
    () => buildDynamicArenaView({ playerCount, handSize, scenario }),
    [playerCount, handSize, scenario],
  );

  const [view, setView] = useState(generatedView);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    adapter.setSimulateRejection(simulateReject);
  }, [adapter, simulateReject]);

  useEffect(() => {
    adapter.loadView(generatedView);
    setView(adapter.getView());
    setSelectedIds([]);
    setFeedback(null);
    return adapter.subscribeView((next) => {
      setView(next);
    });
  }, [adapter, generatedView]);

  const handleToggleCard = (cardId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        setFeedback(null);
        return prev.filter((id) => id !== cardId);
      }
      const cap = Math.min(view.legalActions.maxPlayCount, view.localHand.length);
      if (prev.length >= cap) {
        setFeedback(`Maximum ${cap} cards`);
        return prev;
      }
      setFeedback(null);
      return [...prev, cardId];
    });
  };

  const handleSubmitCommand = (command: GameCommand) => {
    setPending(true);
    setFeedback(null);
    void adapter.submitCommand(command).then((ack) => {
      setPending(false);
      if (!ack.ok) {
        setFeedback(ack.message);
      } else {
        setSelectedIds([]);
      }
    });
  };

  const liveUrl = `/arena/live?players=${playerCount}&hand=${handSize}&scenario=${scenario}${
    simulateReject ? '&reject=1' : ''
  }`;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-arena-bg">
      {/* Pure gameplay arena surface */}
      <GameArena
        view={view}
        selectedCardIds={selectedIds}
        pending={pending}
        feedbackMessage={feedback}
        onToggleCard={handleToggleCard}
        onClearSelection={() => {
          setSelectedIds([]);
          setFeedback(null);
        }}
        onSubmitCommand={handleSubmitCommand}
        onOpenSettings={() => {
          setDrawerOpen(true);
        }}
        suppressRotatePrompt
      />

      {/* Floating toggle button to open dev review controls */}
      {!drawerOpen ? (
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(true);
          }}
          className="fixed bottom-3 left-3 z-50 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-gold/70 bg-surface-raised/95 px-3 py-1.5 text-xs font-semibold text-gold shadow-[var(--shadow-dialog)] hover:bg-surface"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>M2 Review Controls</span>
        </button>
      ) : (
        <aside
          aria-label="M2 Arena Review Controls"
          className="fixed top-2 left-2 z-50 flex max-h-[calc(100dvh-16px)] w-[290px] flex-col gap-3 overflow-y-auto rounded-[var(--radius-dialog)] border border-border-control/80 bg-surface-raised/96 p-3.5 text-text-primary shadow-[var(--shadow-dialog)] backdrop-blur-sm"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
            <div>
              <StatusPill tone="mock">M2 Arena Workbench</StatusPill>
            </div>
            <GameButton
              variant="icon"
              aria-label="Close review drawer"
              onClick={() => {
                setDrawerOpen(false);
              }}
              className="!min-h-[34px] !min-w-[34px] !p-1"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </GameButton>
          </div>

          <div>
            <div className="mb-1 text-[11px] font-semibold text-text-secondary">
              Players (2–8 cyclic seats)
            </div>
            <div className="grid grid-cols-7 gap-1">
              {ARENA_PLAYER_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    setPlayerCount(count);
                  }}
                  className={[
                    'min-h-[34px] cursor-pointer rounded-md border text-xs font-semibold',
                    playerCount === count
                      ? 'border-gold bg-gold text-on-gold'
                      : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                  ].join(' ')}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 text-[11px] font-semibold text-text-secondary">
              Hand size (0–104 cards)
            </div>
            <div className="grid grid-cols-4 gap-1">
              {ARENA_HAND_SIZE_PRESETS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setHandSize(size);
                  }}
                  className={[
                    'min-h-[32px] cursor-pointer rounded-md border tabular-nums text-xs font-medium',
                    handSize === size
                      ? 'border-gold bg-gold text-on-gold font-semibold'
                      : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                  ].join(' ')}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 text-[11px] font-semibold text-text-secondary">Scenario state</div>
            <div className="grid grid-cols-2 gap-1">
              {SCENARIO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setScenario(opt.id);
                  }}
                  className={[
                    'min-h-[34px] cursor-pointer rounded-md border px-2 text-left text-[11px] font-medium',
                    scenario === opt.id
                      ? 'border-gold bg-surface text-gold'
                      : 'border-border-subtle bg-arena-bg/60 text-text-secondary hover:text-text-primary',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border-subtle bg-surface px-2.5 py-2 text-xs text-text-secondary">
            <input
              type="checkbox"
              checked={simulateReject}
              onChange={(e) => {
                setSimulateReject(e.target.checked);
              }}
              className="h-4 w-4 accent-[var(--gold)]"
            />
            <span>Simulate rejected command</span>
          </label>

          <div className="flex flex-col gap-1.5 border-t border-border-subtle pt-2">
            <Link
              to={liveUrl}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-gold px-3 text-xs font-semibold text-on-gold hover:bg-gold-highlight"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Clean Full-Viewport Preview</span>
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 text-xs font-medium text-text-secondary hover:text-text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to M0 Workbench</span>
            </Link>
          </div>
        </aside>
      )}
    </div>
  );
}
