import crypto from 'node:crypto';
import {
  ROOM_POLICY_DEFAULTS,
  getDefaultDeckCount,
  type CommandAck,
  type DeckCount,
  type GameCommand,
  type PresentationEvent,
  type RoomErrorCode,
  type RoomPublicSnapshot,
  type RoomSessionAck,
  type RoomStatus,
  type SanitizedMatchView,
  type SeatConnection,
  type SimpleAck,
} from '@free-arena/contracts';
import {
  applyCommand,
  applyPlayerConnectionChange,
  applyPlayerRemoval,
  applyTimeout,
  createMatch,
  createSecureRandom,
  projectSanitizedView,
  type AuthoritativeMatchState,
  type RandomSource,
} from '@free-arena/game-core';

export interface ServerRoomMember {
  id: string;
  name: string;
  seatIndex: number;
  isHost: boolean;
  connection: SeatConnection;
  socketId: string | null;
  reconnectToken: string;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  disconnectedAtMs: number | null;
}

export interface ServerRoom {
  code: string;
  status: RoomStatus;
  maxPlayers: number;
  deckCount: DeckCount;
  hostId: string;
  createdAtMs: number;
  lastActivityAtMs: number;
  finishedAtMs: number | null;
  members: ServerRoomMember[];
  matchState: AuthoritativeMatchState | null;
  turnTimer: ReturnType<typeof setTimeout> | null;
  matchCounter: number;
}

export interface RoomBroadcaster {
  sendRoomSnapshot: (socketId: string, room: RoomPublicSnapshot) => void;
  sendMatchUpdate: (
    socketId: string,
    payload: { view: SanitizedMatchView; events: PresentationEvent[]; serverNowMs: number },
  ) => void;
}

export interface RoomManagerOptions {
  maxRooms?: number;
  turnDurationMs?: number;
  reconnectGraceMs?: number;
  finishedRoomTtlMs?: number;
  abandonedRoomTtlMs?: number;
  cleanupIntervalMs?: number;
  rng?: RandomSource;
  now?: () => number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSecureCode(existing: ReadonlyMap<string, ServerRoom>): string {
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      const b = bytes[i] ?? 0;
      code += CODE_ALPHABET[b % CODE_ALPHABET.length] ?? 'A';
    }
    if (!existing.has(code)) return code;
  }
  throw new Error('Failed to generate unique room code.');
}

function generateReconnectToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

function errSession(code: RoomErrorCode, message: string): RoomSessionAck {
  return { ok: false, code, message };
}

function errSimple(code: RoomErrorCode, message: string): SimpleAck {
  return { ok: false, code, message };
}

/**
 * Authoritative in-memory Private Room & Match Manager (M7).
 * - Reuses `@free-arena/game-core` for 100% of gameplay transitions and invariants.
 * - Enforces per-recipient sanitized views (never broadcasts private hands or tokens).
 * - Manages strict 30s turn timers, 30s reconnect grace, clockwise host migration,
 *   no mid-match joins, rematch-to-lobby, and 2-hour TTL / empty-room cleanup.
 */
export class RoomManager {
  private readonly rooms = new Map<string, ServerRoom>();
  private readonly socketToSession = new Map<string, { code: string; playerId: string }>();
  private readonly broadcaster: RoomBroadcaster;

  private readonly maxRooms: number;
  private readonly turnDurationMs: number;
  private readonly reconnectGraceMs: number;
  private readonly finishedRoomTtlMs: number;
  private readonly abandonedRoomTtlMs: number;
  private readonly rng: RandomSource;
  private readonly now: () => number;
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private memberSeq = 0;

  constructor(broadcaster: RoomBroadcaster, options?: RoomManagerOptions) {
    this.broadcaster = broadcaster;
    this.maxRooms = options?.maxRooms ?? 50;
    this.turnDurationMs = options?.turnDurationMs ?? ROOM_POLICY_DEFAULTS.turnDurationMs;
    this.reconnectGraceMs = options?.reconnectGraceMs ?? ROOM_POLICY_DEFAULTS.reconnectGraceMs;
    this.finishedRoomTtlMs = options?.finishedRoomTtlMs ?? ROOM_POLICY_DEFAULTS.finishedRoomTtlMs;
    this.abandonedRoomTtlMs = options?.abandonedRoomTtlMs ?? ROOM_POLICY_DEFAULTS.abandonedRoomTtlMs;
    this.rng = options?.rng ?? createSecureRandom();
    this.now = options?.now ?? (() => Date.now());

    const intervalMs = options?.cleanupIntervalMs ?? 60_000;
    if (intervalMs > 0) {
      this.cleanupTimer = setInterval(() => {
        this.runCleanup();
      }, intervalMs);
      this.cleanupTimer.unref();
    }
  }

  public getStats(): { activeRooms: number; activeSessions: number } {
    return {
      activeRooms: this.rooms.size,
      activeSessions: this.socketToSession.size,
    };
  }

  public createRoom(
    socketId: string,
    params: { nickname: string; maxPlayers: number; deckCount?: DeckCount },
  ): RoomSessionAck {
    if (this.rooms.size >= this.maxRooms) {
      return errSession('SERVER_CAPACITY', 'Server room capacity reached. Please try again later.');
    }

    // Leave any previous room associated with this socket
    this.leaveRoom(socketId);

    const code = generateSecureCode(this.rooms);
    const nowMs = this.now();
    const playerId = this.nextMemberId();
    const reconnectToken = generateReconnectToken();
    const deckCount: DeckCount = params.deckCount ?? getDefaultDeckCount(params.maxPlayers);

    const host: ServerRoomMember = {
      id: playerId,
      name: params.nickname.trim(),
      seatIndex: 0,
      isHost: true,
      connection: 'connected',
      socketId,
      reconnectToken,
      reconnectTimer: null,
      disconnectedAtMs: null,
    };

    const room: ServerRoom = {
      code,
      status: 'lobby',
      maxPlayers: params.maxPlayers,
      deckCount,
      hostId: playerId,
      createdAtMs: nowMs,
      lastActivityAtMs: nowMs,
      finishedAtMs: null,
      members: [host],
      matchState: null,
      turnTimer: null,
      matchCounter: 0,
    };

    this.rooms.set(code, room);
    this.socketToSession.set(socketId, { code, playerId });

    return {
      ok: true,
      playerId,
      reconnectToken,
      room: this.toPublicSnapshot(room),
      matchView: null,
    };
  }

  public joinRoom(
    socketId: string,
    params: { code: string; nickname: string },
  ): RoomSessionAck {
    const code = params.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return errSession('ROOM_NOT_FOUND', 'Room not found or no longer available.');
    }

    // Approved rule: No new players may join an active match
    if (room.status === 'playing') {
      return errSession('MATCH_IN_PROGRESS', 'This match has already started.');
    }

    const activeMembers = room.members.filter((m) => m.connection !== 'removed');
    if (activeMembers.length >= room.maxPlayers) {
      return errSession(
        'ROOM_FULL',
        `This room is full (${activeMembers.length}/${room.maxPlayers} players).`,
      );
    }

    this.leaveRoom(socketId);

    const playerId = this.nextMemberId();
    const reconnectToken = generateReconnectToken();
    const member: ServerRoomMember = {
      id: playerId,
      name: params.nickname.trim(),
      seatIndex: activeMembers.length,
      isHost: false,
      connection: 'connected',
      socketId,
      reconnectToken,
      reconnectTimer: null,
      disconnectedAtMs: null,
    };

    room.members.push(member);
    this.reindexLobbyMembers(room);
    room.lastActivityAtMs = this.now();
    this.socketToSession.set(socketId, { code, playerId });

    this.broadcastRoomSnapshot(room);

    return {
      ok: true,
      playerId,
      reconnectToken,
      room: this.toPublicSnapshot(room),
      matchView: null,
    };
  }

  public reconnectRoom(
    socketId: string,
    params: { code: string; reconnectToken: string },
  ): RoomSessionAck {
    const code = params.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return errSession('ROOM_NOT_FOUND', 'Room no longer exists.');
    }

    const member = room.members.find(
      (m) => m.connection !== 'removed' && this.safeTokenEqual(m.reconnectToken, params.reconnectToken),
    );
    if (!member) {
      return errSession('INVALID_TOKEN', 'Session expired or invalid reconnect token.');
    }

    // Cancel pending 30s reconnect removal timer
    if (member.reconnectTimer) {
      clearTimeout(member.reconnectTimer);
      member.reconnectTimer = null;
    }

    // Detach any old socket mapping for this member
    if (member.socketId && member.socketId !== socketId) {
      this.socketToSession.delete(member.socketId);
    }

    member.socketId = socketId;
    member.connection = 'connected';
    member.disconnectedAtMs = null;
    room.lastActivityAtMs = this.now();
    this.socketToSession.set(socketId, { code, playerId: member.id });

    if (room.matchState) {
      room.matchState = applyPlayerConnectionChange(room.matchState, member.id, 'connected');
      this.emitMatchToAll(room, [
        {
          matchId: room.matchState.matchId,
          eventId: `${room.matchState.matchId}-reconn-${room.matchState.stateVersion}`,
          stateVersion: room.matchState.stateVersion,
          type: 'SNAPSHOT_RESTORED',
          actorId: member.id,
          summary: `${member.name} reconnected`,
        },
      ]);
    }

    this.broadcastRoomSnapshot(room);

    const matchView = room.matchState
      ? projectSanitizedView(room.matchState, member.id, this.now())
      : null;

    return {
      ok: true,
      playerId: member.id,
      reconnectToken: member.reconnectToken,
      room: this.toPublicSnapshot(room),
      matchView,
    };
  }

  public setDeckCount(socketId: string, deckCount: DeckCount): SimpleAck {
    const resolved = this.resolveMember(socketId);
    if (!resolved) return errSimple('NOT_IN_ROOM', 'You are not in a room.');
    const { room, member } = resolved;

    if (!member.isHost || room.hostId !== member.id) {
      return errSimple('NOT_HOST', 'Only the host can change deck configuration.');
    }
    if (room.status !== 'lobby') {
      return errSimple('MATCH_IN_PROGRESS', 'Cannot change deck during an active match.');
    }

    room.deckCount = deckCount;
    room.lastActivityAtMs = this.now();
    this.broadcastRoomSnapshot(room);
    return { ok: true };
  }

  public startMatch(socketId: string): SimpleAck {
    const resolved = this.resolveMember(socketId);
    if (!resolved) return errSimple('NOT_IN_ROOM', 'You are not in a room.');
    const { room, member } = resolved;

    if (!member.isHost || room.hostId !== member.id) {
      return errSimple('NOT_HOST', 'Only the host can start the match.');
    }
    if (room.status !== 'lobby') {
      return errSimple('MATCH_IN_PROGRESS', 'Match is already in progress.');
    }

    const activeMembers = room.members.filter((m) => m.connection === 'connected');
    if (activeMembers.length < ROOM_POLICY_DEFAULTS.minPlayers) {
      return errSimple('NOT_ENOUGH_PLAYERS', 'At least 2 connected players are required to start.');
    }

    // Keep only currently connected members as seats in the new match
    room.members = activeMembers.map((m, idx) => ({ ...m, seatIndex: idx }));
    room.matchCounter += 1;
    const nowMs = this.now();

    const { state, events } = createMatch(
      {
        matchId: `${room.code}-m${room.matchCounter}`,
        mode: 'online',
        roomCode: room.code,
        deckCount: room.deckCount,
        turnDurationMs: this.turnDurationMs,
        seats: room.members.map((m) => ({
          id: m.id,
          name: m.name,
          isLocal: false,
          isHost: m.isHost,
          connection: 'connected',
        })),
      },
      this.rng,
      nowMs,
    );

    room.status = 'playing';
    room.finishedAtMs = null;
    room.matchState = state;
    room.lastActivityAtMs = nowMs;

    this.armTurnTimer(room);
    this.broadcastRoomSnapshot(room);
    this.emitMatchToAll(room, [...events]);

    return { ok: true };
  }

  public submitCommand(socketId: string, command: GameCommand): CommandAck {
    const resolved = this.resolveMember(socketId);
    if (!resolved) {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'DISCONNECTED',
        message: 'Not connected to an active room.',
      };
    }

    const { room, member } = resolved;
    if (!room.matchState || room.status !== 'playing') {
      return {
        ok: false,
        actionId: command.actionId,
        code: 'ACTION_UNAVAILABLE',
        message: 'No active match in progress.',
      };
    }

    const nowMs = this.now();
    // Strict authoritative deadline check before evaluating command
    if (room.matchState.turnDeadlineMs !== null && nowMs >= room.matchState.turnDeadlineMs) {
      this.handleTurnTimeout(room.code);
      return {
        ok: false,
        actionId: command.actionId,
        code: 'OUT_OF_TURN',
        message: 'Turn deadline expired.',
      };
    }

    const result = applyCommand(
      room.matchState,
      {
        ...command,
        actorId: member.id,
        matchId: room.matchState.matchId,
      },
      nowMs,
    );

    if (!result.ok) {
      return result.ack;
    }

    room.matchState = result.state;
    room.lastActivityAtMs = nowMs;
    this.syncRoomPostTransition(room, [...result.events]);

    return result.ack;
  }

  public requestRematch(socketId: string): SimpleAck {
    const resolved = this.resolveMember(socketId);
    if (!resolved) return errSimple('NOT_IN_ROOM', 'You are not in a room.');
    const { room } = resolved;

    if (room.status === 'playing') {
      return errSimple('MATCH_IN_PROGRESS', 'Cannot rematch while match is still active.');
    }

    // Approved rule: Rematch returns remaining connected players to the lobby for manual host start
    this.clearTurnTimer(room);
    room.status = 'lobby';
    room.matchState = null;
    room.finishedAtMs = null;
    room.members = room.members.filter((m) => m.connection === 'connected');
    this.reindexLobbyMembers(room);
    this.ensureValidHost(room);
    room.lastActivityAtMs = this.now();

    if (room.members.length === 0) {
      this.deleteRoom(room.code);
      return { ok: true };
    }

    this.broadcastRoomSnapshot(room);
    return { ok: true };
  }

  public handleSocketDisconnect(socketId: string): void {
    const session = this.socketToSession.get(socketId);
    if (!session) return;
    this.socketToSession.delete(socketId);

    const room = this.rooms.get(session.code);
    if (!room) return;
    const member = room.members.find((m) => m.id === session.playerId);
    if (!member || member.connection === 'removed') return;

    // Only mark disconnected if this socket is still the active socket for the member
    if (member.socketId !== socketId) return;

    const nowMs = this.now();
    member.socketId = null;
    member.connection = 'reconnecting';
    member.disconnectedAtMs = nowMs;
    room.lastActivityAtMs = nowMs;

    if (room.matchState) {
      room.matchState = applyPlayerConnectionChange(room.matchState, member.id, 'reconnecting');
      this.emitMatchToAll(room, []);
    }

    this.broadcastRoomSnapshot(room);

    // Start strict 30-second reconnect grace timer
    if (member.reconnectTimer) clearTimeout(member.reconnectTimer);
    member.reconnectTimer = setTimeout(() => {
      member.reconnectTimer = null;
      this.finalizeMemberRemoval(room.code, member.id);
    }, this.reconnectGraceMs);
    member.reconnectTimer.unref();
  }

  public leaveRoom(socketId: string): SimpleAck {
    const session = this.socketToSession.get(socketId);
    if (!session) return { ok: true };
    this.socketToSession.delete(socketId);

    this.finalizeMemberRemoval(session.code, session.playerId);
    return { ok: true };
  }

  public runCleanup(): void {
    const nowMs = this.now();
    for (const [code, room] of this.rooms.entries()) {
      const hasAnyReserved = room.members.some((m) => m.connection !== 'removed');
      if (!hasAnyReserved) {
        this.deleteRoom(code);
        continue;
      }

      if (room.status === 'finished' && room.finishedAtMs !== null) {
        if (nowMs - room.finishedAtMs >= this.finishedRoomTtlMs) {
          this.deleteRoom(code);
          continue;
        }
      }

      if (room.status === 'lobby' && nowMs - room.lastActivityAtMs >= this.abandonedRoomTtlMs) {
        this.deleteRoom(code);
      }
    }
  }

  public dispose(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    for (const code of Array.from(this.rooms.keys())) {
      this.deleteRoom(code);
    }
    this.socketToSession.clear();
  }

  private finalizeMemberRemoval(code: string, playerId: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    const member = room.members.find((m) => m.id === playerId);
    if (!member || member.connection === 'removed') return;

    if (member.reconnectTimer) {
      clearTimeout(member.reconnectTimer);
      member.reconnectTimer = null;
    }
    if (member.socketId) {
      this.socketToSession.delete(member.socketId);
      member.socketId = null;
    }

    // Invalidate reconnect token on permanent departure
    member.reconnectToken = '';
    member.connection = 'removed';
    room.lastActivityAtMs = this.now();

    // Migrate host clockwise to next connected player if host left
    this.ensureValidHost(room);

    if (room.status === 'playing' && room.matchState) {
      const res = applyPlayerRemoval(room.matchState, playerId, this.now());
      if (res.ok) {
        room.matchState = res.state;
        this.syncRoomPostTransition(room, [...res.events]);
      }
    } else {
      room.members = room.members.filter((m) => m.connection !== 'removed');
      this.reindexLobbyMembers(room);
    }

    // Immediate deletion if genuinely empty with no reserved reconnecting memberships
    const anyRemaining = room.members.some((m) => m.connection !== 'removed');
    if (!anyRemaining) {
      this.deleteRoom(code);
      return;
    }

    this.broadcastRoomSnapshot(room);
  }

  private handleTurnTimeout(code: string): void {
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing' || !room.matchState) return;
    this.clearTurnTimer(room);

    const nowMs = this.now();
    const res = applyTimeout(room.matchState, nowMs, this.rng);
    if (!res.ok) {
      this.armTurnTimer(room);
      return;
    }

    room.matchState = res.state;
    room.lastActivityAtMs = nowMs;
    this.syncRoomPostTransition(room, [...res.events]);
  }

  private syncRoomPostTransition(room: ServerRoom, events: PresentationEvent[]): void {
    const state = room.matchState;
    if (!state) return;

    const isEnded =
      state.phase === 'MATCH_FINISHED' ||
      state.phase === 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS';

    if (isEnded) {
      this.clearTurnTimer(room);
      room.status = 'finished';
      room.finishedAtMs = this.now();
      this.broadcastRoomSnapshot(room);
    } else {
      this.armTurnTimer(room);
    }

    this.emitMatchToAll(room, events);
  }

  private armTurnTimer(room: ServerRoom): void {
    this.clearTurnTimer(room);
    const deadline = room.matchState?.turnDeadlineMs ?? null;
    if (!deadline || room.status !== 'playing') return;

    const delayMs = Math.max(0, deadline - this.now());
    room.turnTimer = setTimeout(() => {
      room.turnTimer = null;
      this.handleTurnTimeout(room.code);
    }, delayMs);
    room.turnTimer.unref();
  }

  private clearTurnTimer(room: ServerRoom): void {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
  }

  private ensureValidHost(room: ServerRoom): void {
    const currentHost = room.members.find(
      (m) => m.id === room.hostId && m.connection !== 'removed',
    );
    if (currentHost) return;

    // Automatic clockwise host migration to next connected player (fallback to any non-removed)
    const oldIdx = room.members.findIndex((m) => m.id === room.hostId);
    const start = oldIdx >= 0 ? oldIdx : 0;
    let nextHost: ServerRoomMember | null = null;

    for (let offset = 1; offset <= room.members.length; offset += 1) {
      const cand = room.members[(start + offset) % room.members.length];
      if (cand && cand.connection === 'connected') {
        nextHost = cand;
        break;
      }
    }
    if (!nextHost) {
      nextHost = room.members.find((m) => m.connection !== 'removed') ?? null;
    }

    for (const m of room.members) {
      m.isHost = nextHost !== null && m.id === nextHost.id;
    }
    if (nextHost) {
      room.hostId = nextHost.id;
      if (room.matchState) {
        room.matchState = {
          ...room.matchState,
          seats: room.matchState.seats.map((s) => ({
            ...s,
            isHost: s.id === nextHost.id,
          })),
        };
      }
    }
  }

  private reindexLobbyMembers(room: ServerRoom): void {
    room.members.forEach((m, idx) => {
      m.seatIndex = idx;
    });
  }

  private deleteRoom(code: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    this.clearTurnTimer(room);
    for (const m of room.members) {
      if (m.reconnectTimer) {
        clearTimeout(m.reconnectTimer);
        m.reconnectTimer = null;
      }
      if (m.socketId) {
        this.socketToSession.delete(m.socketId);
      }
    }
    this.rooms.delete(code);
  }

  private resolveMember(
    socketId: string,
  ): { room: ServerRoom; member: ServerRoomMember } | null {
    const session = this.socketToSession.get(socketId);
    if (!session) return null;
    const room = this.rooms.get(session.code);
    if (!room) return null;
    const member = room.members.find((m) => m.id === session.playerId && m.connection !== 'removed');
    if (!member) return null;
    return { room, member };
  }

  private toPublicSnapshot(room: ServerRoom): RoomPublicSnapshot {
    return {
      code: room.code,
      status: room.status,
      maxPlayers: room.maxPlayers,
      deckCount: room.deckCount,
      turnSeconds: 30,
      hostId: room.hostId,
      members: room.members
        .filter((m) => m.connection !== 'removed')
        .map((m) => ({
          id: m.id,
          name: m.name,
          seatIndex: m.seatIndex,
          isHost: m.isHost,
          connection: m.connection,
        })),
      serverNowMs: this.now(),
    };
  }

  private broadcastRoomSnapshot(room: ServerRoom): void {
    const snap = this.toPublicSnapshot(room);
    for (const m of room.members) {
      if (m.socketId && m.connection === 'connected') {
        this.broadcaster.sendRoomSnapshot(m.socketId, snap);
      }
    }
  }

  /**
   * Non-negotiable privacy boundary: projects a separately sanitized view for EACH
   * connected player and emits it only to that player's individual socketId.
   */
  private emitMatchToAll(room: ServerRoom, events: PresentationEvent[]): void {
    if (!room.matchState) return;
    const nowMs = this.now();
    for (const m of room.members) {
      if (m.socketId && m.connection === 'connected') {
        const sanitized = projectSanitizedView(room.matchState, m.id, nowMs);
        this.broadcaster.sendMatchUpdate(m.socketId, {
          view: sanitized,
          events,
          serverNowMs: nowMs,
        });
      }
    }
  }

  private safeTokenEqual(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false;
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  }

  private nextMemberId(): string {
    this.memberSeq += 1;
    return `u${this.memberSeq}`;
  }
}
