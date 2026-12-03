import { io, type Socket } from 'socket.io-client';
import type {
  CommandAck,
  ConnectionStatus,
  DeckCount,
  GameCommand,
  GameSession,
  MatchUpdateEnvelope,
  PresentationEvent,
  PresentationEventListener,
  RoomPublicSnapshot,
  RoomSessionAck,
  SanitizedMatchView,
  SimpleAck,
  ViewListener,
} from '@free-arena/contracts';

interface StoredSession {
  code: string;
  playerId: string;
  reconnectToken: string;
}

export interface OnlineRoomState {
  room: RoomPublicSnapshot | null;
  playerId: string | null;
  connectionStatus: ConnectionStatus;
  reconnectRemainingMs: number | null;
  lastError: string | null;
}

type RoomStateListener = (state: OnlineRoomState) => void;

const SESSION_STORAGE_KEY = 'free-arena-online-session-v1';
const CONNECT_TIMEOUT_MS = 35_000; // Handles Render free-tier cold-start wakeups gracefully
const COMMAND_ACK_TIMEOUT_MS = 8_000;

function resolveServerUrl(): string {
  const envUrl = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (envUrl && envUrl.trim().length > 0) return envUrl.trim();
  if (typeof window !== 'undefined' && window.location.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:3001`;
  }
  return 'http://localhost:3001';
}

function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (parsed.code && parsed.playerId && parsed.reconnectToken) {
      return {
        code: parsed.code,
        playerId: parsed.playerId,
        reconnectToken: parsed.reconnectToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore private browsing storage quota errors
  }
}

/**
 * Production Online Multiplayer Session Adapter (M7-D).
 * - Implements the shared `GameSession` boundary for `MatchScreen` / `GameArena`.
 * - Connects lazily only when user enters Create/Join/Lobby/Online Match (zero overhead for Offline CPU).
 * - Stores anonymous reconnect token strictly in `sessionStorage` (never URLs or logs).
 * - Syncs server clock offset locally for smooth countdown rendering without per-second server traffic.
 */
export class OnlineSessionAdapter implements GameSession {
  public readonly isMock = false;

  private socket: Socket | null = null;
  private room: RoomPublicSnapshot | null = null;
  private playerId: string | null = null;
  private reconnectToken: string | null = null;
  private matchView: SanitizedMatchView | null = null;
  private connectionStatus: ConnectionStatus = 'disconnected';
  private disconnectedAtMs: number | null = null;
  private lastError: string | null = null;
  private serverOffsetMs = 0;

  private readonly viewListeners = new Set<ViewListener>();
  private readonly eventListeners = new Set<PresentationEventListener>();
  private readonly roomListeners = new Set<RoomStateListener>();
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private lastEmittedSecond: number | null = null;
  private lastEmittedReconnectSecond: number | null = null;

  constructor() {
    const saved = readStoredSession();
    if (saved) {
      this.playerId = saved.playerId;
      this.reconnectToken = saved.reconnectToken;
    }
  }

  public getRoomState(): OnlineRoomState {
    const reconnectRemainingMs =
      this.connectionStatus === 'reconnecting' && this.disconnectedAtMs !== null
        ? Math.max(0, 30_000 - (Date.now() - this.disconnectedAtMs))
        : null;

    return {
      room: this.room,
      playerId: this.playerId,
      connectionStatus: this.connectionStatus,
      reconnectRemainingMs,
      lastError: this.lastError,
    };
  }

  public hasMatchView(): boolean {
    return this.matchView !== null;
  }

  /**
   * Quietly pre-opens the Socket.IO connection when the user enters Multiplayer/Create/Join
   * so clicking "Create Room" or "Join Room" completes in ~20ms with zero handshake wait.
   */
  public warmupConnection(): void {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (this.socket?.connected) return;
    void this.ensureConnected();
  }

  public getView(): SanitizedMatchView {
    if (!this.matchView) {
      throw new Error('No active online match view.');
    }
    const estServerNow = Date.now() + this.serverOffsetMs;
    const deadlineEpoch = this.matchView.turnDeadline?.deadlineEpochMs ?? null;
    const remainingMs =
      deadlineEpoch !== null
        ? Math.max(0, deadlineEpoch - estServerNow)
        : (this.matchView.turnDeadline?.remainingMs ?? 0);

    const reconnectRemainingMs =
      this.connectionStatus === 'reconnecting' && this.disconnectedAtMs !== null
        ? Math.max(0, 30_000 - (Date.now() - this.disconnectedAtMs))
        : null;

    return {
      ...this.matchView,
      connectionStatus: this.connectionStatus,
      reconnectRemainingMs,
      turnDeadline: this.matchView.turnDeadline
        ? {
            ...this.matchView.turnDeadline,
            remainingMs,
          }
        : null,
    };
  }

  public subscribeRoom(listener: RoomStateListener): () => void {
    this.roomListeners.add(listener);
    listener(this.getRoomState());
    return () => {
      this.roomListeners.delete(listener);
    };
  }

  public subscribeView(listener: ViewListener): () => void {
    this.viewListeners.add(listener);
    if (this.matchView) {
      listener(this.getView());
    }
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

  public async createRoom(params: {
    nickname: string;
    maxPlayers: number;
    deckCount: DeckCount;
  }): Promise<RoomSessionAck> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        ok: false,
        code: 'SERVER_CAPACITY',
        message: 'You are currently offline. Play vs CPU is available offline.',
      };
    }
    const sock = await this.ensureConnected();
    if (!sock) {
      return {
        ok: false,
        code: 'SERVER_CAPACITY',
        message:
          'Multiplayer server did not respond (it may be waking up from sleep). Please retry in a few seconds.',
      };
    }

    const ack = await this.emitAck<RoomSessionAck>(sock, 'room:create', params);
    if (ack.ok) {
      this.applySessionAck(ack);
    } else {
      this.lastError = ack.message;
      this.emitRoomState();
    }
    return ack;
  }

  public async joinRoom(params: { code: string; nickname: string }): Promise<RoomSessionAck> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        ok: false,
        code: 'SERVER_CAPACITY',
        message: 'You are currently offline. Play vs CPU is available offline.',
      };
    }
    const sock = await this.ensureConnected();
    if (!sock) {
      return {
        ok: false,
        code: 'SERVER_CAPACITY',
        message:
          'Multiplayer server did not respond (it may be waking up from sleep). Please retry in a few seconds.',
      };
    }

    const ack = await this.emitAck<RoomSessionAck>(sock, 'room:join', params);
    if (ack.ok) {
      this.applySessionAck(ack);
    } else {
      this.lastError = ack.message;
      this.emitRoomState();
    }
    return ack;
  }

  public async tryReconnect(): Promise<RoomSessionAck | null> {
    const saved = readStoredSession();
    if (!saved) return null;

    const sock = await this.ensureConnected();
    if (!sock) return null;

    const ack = await this.emitAck<RoomSessionAck>(sock, 'room:reconnect', {
      code: saved.code,
      reconnectToken: saved.reconnectToken,
    });
    if (ack.ok) {
      this.applySessionAck(ack);
    } else {
      writeStoredSession(null);
      this.clearLocalRoomState();
    }
    return ack;
  }

  public async setDeckCount(deckCount: DeckCount): Promise<SimpleAck> {
    if (!this.socket || !this.socket.connected) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Not connected to server.' };
    }
    return this.emitAck<SimpleAck>(this.socket, 'room:set_deck', { deckCount });
  }

  public async startMatch(): Promise<SimpleAck> {
    if (!this.socket || !this.socket.connected) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Not connected to server.' };
    }
    return this.emitAck<SimpleAck>(this.socket, 'room:start');
  }

  public async requestRematch(): Promise<SimpleAck> {
    if (!this.socket || !this.socket.connected) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Not connected to server.' };
    }
    const ack = await this.emitAck<SimpleAck>(this.socket, 'room:rematch');
    if (ack.ok) {
      this.matchView = null;
    }
    return ack;
  }

  public async leaveRoom(): Promise<void> {
    writeStoredSession(null);
    if (this.socket && this.socket.connected) {
      await this.emitAck<SimpleAck>(this.socket, 'room:leave').catch(() => undefined);
    }
    this.clearLocalRoomState();
    this.disconnectSocket();
  }

  public async submitCommand(command: GameCommand): Promise<CommandAck> {
    if (!this.socket || !this.socket.connected) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'DISCONNECTED',
        message: 'Disconnected from server. Waiting to reconnect…',
      };
    }
    return this.emitAck<CommandAck>(
      this.socket,
      'game:command',
      command,
      COMMAND_ACK_TIMEOUT_MS,
    );
  }

  public dispose(): void {
    // Only clear per-screen view listeners; keep room membership alive across Lobby <-> Match routes
    this.viewListeners.clear();
    this.eventListeners.clear();
  }

  private async ensureConnected(): Promise<Socket | null> {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    if (!this.socket) {
      this.connectionStatus = 'connecting';
      this.emitRoomState();

      const sock = io(resolveServerUrl(), {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 500,
        reconnectionDelayMax: 3_000,
        timeout: CONNECT_TIMEOUT_MS,
      });

      sock.on('connect', () => {
        const wasReconnecting = this.connectionStatus === 'reconnecting';
        this.connectionStatus = 'connected';
        this.disconnectedAtMs = null;
        this.lastError = null;
        this.emitRoomState();

        // Automatically restore anonymous seat after transient drop
        if (wasReconnecting && this.room && this.reconnectToken) {
          void this.emitAck<RoomSessionAck>(sock, 'room:reconnect', {
            code: this.room.code,
            reconnectToken: this.reconnectToken,
          }).then((ack) => {
            if (ack.ok) {
              this.applySessionAck(ack);
            } else {
              writeStoredSession(null);
              this.clearLocalRoomState();
            }
          });
        }
      });

      sock.on('disconnect', () => {
        if (this.room) {
          this.connectionStatus = 'reconnecting';
          this.disconnectedAtMs = Date.now();
          this.emitRoomState();
          if (this.matchView) this.emitView();
        } else {
          this.connectionStatus = 'disconnected';
          this.emitRoomState();
        }
      });

      sock.on('room:update', (snapshot: RoomPublicSnapshot) => {
        this.serverOffsetMs = snapshot.serverNowMs - Date.now();
        this.room = snapshot;
        if (snapshot.status === 'lobby') {
          this.matchView = null;
        }
        this.emitRoomState();
      });

      sock.on('match:update', (envelope: MatchUpdateEnvelope) => {
        this.serverOffsetMs = envelope.serverNowMs - Date.now();
        this.matchView = envelope.view;
        this.lastEmittedSecond = null;
        this.ensureTickTimer();
        this.emitView();
        for (const evt of envelope.events) {
          this.emitEvent(evt);
        }
      });

      this.socket = sock;
    } else if (!this.socket.connected) {
      this.socket.connect();
    }

    const activeSock = this.socket;
    return new Promise((resolve) => {
      if (activeSock.connected) {
        resolve(activeSock);
        return;
      }
      const timer = setTimeout(() => {
        activeSock.off('connect', onConnect);
        activeSock.off('connect_error', onError);
        resolve(null);
      }, CONNECT_TIMEOUT_MS);

      const onConnect = () => {
        clearTimeout(timer);
        activeSock.off('connect_error', onError);
        resolve(activeSock);
      };
      const onError = (err: Error) => {
        // Only abort immediately on hard server rejections; allow seamless websocket -> polling fallback
        if (err.message === 'ORIGIN_NOT_ALLOWED' || err.message === 'SERVER_CAPACITY') {
          clearTimeout(timer);
          activeSock.off('connect', onConnect);
          activeSock.off('connect_error', onError);
          resolve(null);
        }
      };

      activeSock.once('connect', onConnect);
      activeSock.on('connect_error', onError);
    });
  }

  private applySessionAck(ack: Extract<RoomSessionAck, { ok: true }>): void {
    this.serverOffsetMs = ack.room.serverNowMs - Date.now();
    this.room = ack.room;
    this.playerId = ack.playerId;
    this.reconnectToken = ack.reconnectToken;
    this.connectionStatus = 'connected';
    this.disconnectedAtMs = null;
    this.lastError = null;
    writeStoredSession({
      code: ack.room.code,
      playerId: ack.playerId,
      reconnectToken: ack.reconnectToken,
    });

    if (ack.matchView) {
      this.matchView = ack.matchView;
      this.ensureTickTimer();
      this.emitView();
    }
    this.emitRoomState();
  }

  private clearLocalRoomState(): void {
    this.room = null;
    this.playerId = null;
    this.reconnectToken = null;
    this.matchView = null;
    this.disconnectedAtMs = null;
    this.stopTickTimer();
    this.emitRoomState();
  }

  private disconnectSocket(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.connectionStatus = 'disconnected';
    this.emitRoomState();
  }

  private ensureTickTimer(): void {
    if (this.tickTimer !== null) return;
    this.tickTimer = setInterval(() => {
      if (this.matchView?.turnDeadline) {
        const estServerNow = Date.now() + this.serverOffsetMs;
        const deadlineEpoch = this.matchView.turnDeadline.deadlineEpochMs;
        const remainingMs =
          deadlineEpoch !== null
            ? Math.max(0, deadlineEpoch - estServerNow)
            : this.matchView.turnDeadline.remainingMs;
        const sec = Math.ceil(remainingMs / 1000);
        if (sec !== this.lastEmittedSecond) {
          this.lastEmittedSecond = sec;
          this.emitView();
        }
      }
      if (this.connectionStatus === 'reconnecting' && this.disconnectedAtMs !== null) {
        const recSec = Math.ceil(Math.max(0, 30_000 - (Date.now() - this.disconnectedAtMs)) / 1000);
        if (recSec !== this.lastEmittedReconnectSecond) {
          this.lastEmittedReconnectSecond = recSec;
          this.emitRoomState();
        }
      }
    }, 250);
  }

  private stopTickTimer(): void {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.lastEmittedSecond = null;
    this.lastEmittedReconnectSecond = null;
  }

  private emitAck<T>(
    socket: Socket,
    event: string,
    payload?: unknown,
    timeoutMs = CONNECT_TIMEOUT_MS,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Server request timed out.'));
      }, timeoutMs);

      const handleAck = (ack: T) => {
        clearTimeout(timer);
        resolve(ack);
      };

      if (payload === undefined) {
        socket.emit(event, handleAck);
      } else {
        socket.emit(event, payload, handleAck);
      }
    });
  }

  private emitRoomState(): void {
    const snap = this.getRoomState();
    for (const listener of this.roomListeners) {
      listener(snap);
    }
  }

  private emitView(): void {
    if (!this.matchView) return;
    const view = this.getView();
    for (const listener of this.viewListeners) {
      listener(view);
    }
  }

  private emitEvent(event: PresentationEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }
}

export const onlineSession = new OnlineSessionAdapter();
