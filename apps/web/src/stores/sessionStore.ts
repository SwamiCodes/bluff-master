import { create } from 'zustand';
import type {
  CommandAck,
  GameCommand,
  PresentationEvent,
  SanitizedMatchView,
} from '@free-arena/contracts';
import { MockSessionAdapter } from '../session/mockSessionAdapter';
import type { FixtureId } from '../session/fixtures';

const defaultAdapter = new MockSessionAdapter({ initialFixture: 'active_4p_kings' });

interface SessionStore {
  adapter: MockSessionAdapter;
  fixtureId: FixtureId;
  view: SanitizedMatchView;
  selectedCardIds: string[];
  pendingActionId: string | null;
  lastEvent: PresentationEvent | null;
  lastError: string | null;
  simulateRejection: boolean;

  selectFixture: (fixtureId: FixtureId) => void;
  setSimulateRejection: (enabled: boolean) => void;
  toggleCardSelection: (cardId: string) => void;
  clearSelection: () => void;
  submitCommand: (command: GameCommand) => Promise<CommandAck>;
  clearError: () => void;
}

export const useSessionStore = create<SessionStore>((set, get) => {
  defaultAdapter.subscribeView((view) => {
    set({ view });
  });
  defaultAdapter.subscribeEvents((event) => {
    set({ lastEvent: event });
  });

  return {
    adapter: defaultAdapter,
    fixtureId: 'active_4p_kings',
    view: defaultAdapter.getView(),
    selectedCardIds: [],
    pendingActionId: null,
    lastEvent: null,
    lastError: null,
    simulateRejection: false,

    selectFixture: (fixtureId) => {
      get().adapter.loadFixture(fixtureId);
      set({
        fixtureId,
        selectedCardIds: [],
        pendingActionId: null,
        lastError: null,
      });
    },

    setSimulateRejection: (enabled) => {
      get().adapter.setSimulateRejection(enabled);
      set({ simulateRejection: enabled });
    },

    toggleCardSelection: (cardId) => {
      const { selectedCardIds, view } = get();
      if (selectedCardIds.includes(cardId)) {
        set({
          selectedCardIds: selectedCardIds.filter((id) => id !== cardId),
          lastError: null,
        });
        return;
      }
      const cap = Math.min(view.legalActions.maxPlayCount, view.localHand.length);
      if (selectedCardIds.length >= cap) {
        set({ lastError: `Maximum ${cap} cards` });
        return;
      }
      set({
        selectedCardIds: [...selectedCardIds, cardId],
        lastError: null,
      });
    },

    clearSelection: () => {
      set({ selectedCardIds: [], lastError: null });
    },

    submitCommand: async (command) => {
      if (get().pendingActionId !== null) {
        return {
          ok: false,
          actionId: command.actionId,
          code: 'ACTION_UNAVAILABLE',
          message: 'An action is already pending.',
        };
      }
      set({ pendingActionId: command.actionId, lastError: null });
      const ack = await get().adapter.submitCommand(command);
      if (!ack.ok) {
        set({ pendingActionId: null, lastError: ack.message });
      } else {
        set({ pendingActionId: null, selectedCardIds: [], lastError: null });
      }
      return ack;
    },

    clearError: () => {
      set({ lastError: null });
    },
  };
});
