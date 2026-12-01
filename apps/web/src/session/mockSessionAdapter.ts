import {
  GameCommandSchema,
  type CommandAck,
  type GameCommand,
  type GameSession,
  type PresentationEvent,
  type PresentationEventListener,
  type SanitizedMatchView,
  type ViewListener,
} from '@free-arena/contracts';
import { MOCK_FIXTURES, type FixtureId } from './fixtures';

export interface MockAdapterOptions {
  initialFixture?: FixtureId;
  /** When true, commands deterministically return a typed rejection without mutating view */
  simulateRejection?: boolean;
}

/**
 * Deterministic UI-only session adapter for M0–M5.
 * Does NOT implement authoritative game rules, CPU AI, or networking.
 * Visibly labeled `isMock: true` on every emitted view.
 */
export class MockSessionAdapter implements GameSession {
  public readonly isMock = true;

  private currentView: SanitizedMatchView;
  private simulateRejection: boolean;
  private readonly viewListeners = new Set<ViewListener>();
  private readonly eventListeners = new Set<PresentationEventListener>();
  private eventCounter = 0;

  constructor(options?: MockAdapterOptions) {
    const fixtureId = options?.initialFixture ?? 'active_4p_kings';
    this.currentView = structuredClone(MOCK_FIXTURES[fixtureId].view);
    this.simulateRejection = options?.simulateRejection ?? false;
  }

  public getView(): SanitizedMatchView {
    return this.currentView;
  }

  public setSimulateRejection(enabled: boolean): void {
    this.simulateRejection = enabled;
  }

  public loadFixture(fixtureId: FixtureId): void {
    this.loadView(
      MOCK_FIXTURES[fixtureId].view,
      `Loaded fixture: ${MOCK_FIXTURES[fixtureId].title}`,
    );
  }

  public loadView(view: SanitizedMatchView, summary = 'Loaded mock scenario'): void {
    this.currentView = structuredClone(view);
    this.emitView();
    this.emitEvent({
      matchId: this.currentView.matchId,
      eventId: this.nextEventId(),
      stateVersion: this.currentView.stateVersion,
      type: 'SNAPSHOT_RESTORED',
      summary,
    });
  }

  public subscribeView(listener: ViewListener): () => void {
    this.viewListeners.add(listener);
    return () => {
      this.viewListeners.delete(listener);
    };
  }

  public subscribeEvents(listener: PresentationEventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public submitCommand(rawCommand: GameCommand): Promise<CommandAck> {
    return Promise.resolve(this.processCommandSync(rawCommand));
  }

  private processCommandSync(rawCommand: GameCommand): CommandAck {
    const parsed = GameCommandSchema.safeParse(rawCommand);
    if (!parsed.success) {
      return {
        ok: false,
        actionId: rawCommand.actionId,
        code: 'INVALID_CARDS',
        message: 'Malformed command payload.',
      };
    }

    const command = parsed.data;

    if (this.simulateRejection) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'MOCK_REJECTED',
        message: 'Simulated rejection (mock mode) — hand and selection preserved.',
      };
    }

    if (command.expectedVersion !== this.currentView.stateVersion) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'STALE_VERSION',
        message: 'State changed before action was processed.',
      };
    }

    if (this.currentView.connectionStatus === 'reconnecting') {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'DISCONNECTED',
        message: 'Actions are disabled while reconnecting.',
      };
    }

    const nextVersion = this.currentView.stateVersion + 1;

    if (command.type === 'PASS') {
      if (!this.currentView.legalActions.canPass) {
        return {
          ok: false,
          actionId: command.actionId,
          code: 'ACTION_UNAVAILABLE',
          message: 'Pass is not available in this state.',
        };
      }

      this.currentView = {
        ...this.currentView,
        stateVersion: nextVersion,
        statusMessage: this.currentView.legalActions.isFinalResponse
          ? 'Mock: Final pass acknowledged'
          : 'Mock: You passed',
      };
      this.emitView();
      this.emitEvent({
        matchId: this.currentView.matchId,
        eventId: this.nextEventId(),
        stateVersion: nextVersion,
        type: 'PASS_ACCEPTED',
        actorId: this.currentView.localPlayerId,
        summary: 'You passed (mock)',
      });
      return { ok: true, actionId: command.actionId, stateVersion: nextVersion };
    }

    if (command.type === 'CALL_BLUFF') {
      if (!this.currentView.legalActions.canCallBluff) {
        return {
          ok: false,
          actionId: command.actionId,
          code: 'ACTION_UNAVAILABLE',
          message: 'Call Bluff is not available in this state.',
        };
      }

      this.currentView = {
        ...this.currentView,
        stateVersion: nextVersion,
        statusMessage: 'Mock: Call Bluff acknowledged',
      };
      this.emitView();
      this.emitEvent({
        matchId: this.currentView.matchId,
        eventId: this.nextEventId(),
        stateVersion: nextVersion,
        type: 'CHALLENGE_ACCEPTED',
        actorId: this.currentView.localPlayerId,
        summary: 'You called Bluff (mock)',
      });
      return { ok: true, actionId: command.actionId, stateVersion: nextVersion };
    }

    // PLAY_CARDS
    if (!this.currentView.legalActions.canPlay) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'ACTION_UNAVAILABLE',
        message: 'Play is not available in this state.',
      };
    }

    if (
      this.currentView.legalActions.lockedRank !== null &&
      command.claimedRank !== this.currentView.legalActions.lockedRank
    ) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'INVALID_RANK',
        message: `Active round rank is locked to ${this.currentView.legalActions.lockedRank}.`,
      };
    }

    if (command.cardIds.length > this.currentView.legalActions.maxPlayCount) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'INVALID_CARDS',
        message: `Select up to ${this.currentView.legalActions.maxPlayCount} cards.`,
      };
    }

    this.currentView = {
      ...this.currentView,
      stateVersion: nextVersion,
      activeRank: command.claimedRank,
      pileCount: this.currentView.pileCount + command.cardIds.length,
      statusMessage: `Mock: Played ${command.cardIds.length} as ${command.claimedRank}`,
    };
    this.emitView();
    this.emitEvent({
      matchId: this.currentView.matchId,
      eventId: this.nextEventId(),
      stateVersion: nextVersion,
      type: 'PLAY_ACCEPTED',
      actorId: this.currentView.localPlayerId,
      count: command.cardIds.length,
      claimedRank: command.claimedRank,
      summary: `Played ${command.cardIds.length} ${command.claimedRank} (mock)`,
    });

    return { ok: true, actionId: command.actionId, stateVersion: nextVersion };
  }

  public dispose(): void {
    this.viewListeners.clear();
    this.eventListeners.clear();
  }

  private nextEventId(): string {
    this.eventCounter += 1;
    return `mock-evt-${this.eventCounter}`;
  }

  private emitView(): void {
    for (const listener of this.viewListeners) {
      listener(this.currentView);
    }
  }

  private emitEvent(event: PresentationEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }
}
