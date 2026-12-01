import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { GameCommand } from '@free-arena/contracts';
import { GameArena } from '../features/arena';
import { buildDynamicArenaView, type ArenaScenarioId } from '../session/arenaFixtures';
import { MockSessionAdapter } from '../session/mockSessionAdapter';

const VALID_SCENARIOS = new Set<ArenaScenarioId>([
  'opening',
  'active',
  'waiting',
  'final_option_a',
  'reconnecting',
  'reveal_false',
  'large_pile',
  'long_names',
]);

/**
 * Clean full-viewport M2 gameplay preview (`/arena/live`) with ZERO workbench chrome.
 * Driven exclusively by MockSessionAdapter and URL query parameters for visual & Playwright review.
 */
export function ArenaLivePreview() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const playerCount = Number(params.get('players') ?? '4');
  const handSize = Number(params.get('hand') ?? '13');
  const rawScenario = params.get('scenario') as ArenaScenarioId | null;
  const scenario: ArenaScenarioId =
    rawScenario && VALID_SCENARIOS.has(rawScenario) ? rawScenario : 'active';
  const simulateReject = params.get('reject') === '1';
  const suppressRotate = params.get('suppressRotate') === '1';

  const adapter = useMemo(() => new MockSessionAdapter({ simulateRejection: simulateReject }), [simulateReject]);

  const initialView = useMemo(
    () => buildDynamicArenaView({ playerCount, handSize, scenario }),
    [playerCount, handSize, scenario],
  );

  const [view, setView] = useState(initialView);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialView.localHand.length >= 2 && scenario !== 'waiting' && scenario !== 'final_option_a'
      ? [initialView.localHand[0]?.id ?? '', initialView.localHand[1]?.id ?? ''].filter(Boolean)
      : [],
  );
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    adapter.loadView(initialView);
    setView(adapter.getView());
    return adapter.subscribeView((next) => {
      setView(next);
    });
  }, [adapter, initialView]);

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

  return (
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
      onExit={() => {
        void navigate('/arena');
      }}
      suppressRotatePrompt={suppressRotate}
    />
  );
}
