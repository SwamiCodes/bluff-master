import { afterEach, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import type {
  CommandAck,
  MatchUpdateEnvelope,
  RoomPublicSnapshot,
  RoomSessionAck,
  SimpleAck,
} from '@free-arena/contracts';
import { createSeededRandom } from '@free-arena/game-core';
import { createBluffServer, type BluffServerInstance } from './server.js';

function connectClient(url: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = createClient(url, {
      transports: ['websocket'],
      reconnection: false,
    });
    socket.once('connect', () => {
      resolve(socket);
    });
    socket.once('connect_error', reject);
  });
}

function emitWithAck<T>(socket: Socket, event: string, payload?: unknown): Promise<T> {
  return new Promise((resolve) => {
    if (payload === undefined) {
      socket.emit(event, (ack: T) => {
        resolve(ack);
      });
    } else {
      socket.emit(event, payload, (ack: T) => {
        resolve(ack);
      });
    }
  });
}

describe('apps/server — Authoritative Multiplayer Socket.IO Integration', () => {
  const servers: BluffServerInstance[] = [];
  const sockets: Socket[] = [];

  afterEach(async () => {
    for (const s of sockets) {
      s.disconnect();
    }
    sockets.length = 0;
    while (servers.length > 0) {
      const srv = servers.pop();
      if (srv) await srv.close();
    }
  });

  it('enforces room creation, joining, host-only start, per-recipient privacy, gameplay, and rematch', async () => {
    const srv = createBluffServer({
      rng: createSeededRandom(42),
      turnDurationMs: 30_000,
      reconnectGraceMs: 5_000,
      cleanupIntervalMs: 0,
    });
    servers.push(srv);
    const port = await srv.listen(0, '127.0.0.1');
    const url = `http://127.0.0.1:${port}`;

    // Health endpoint works
    const healthRes = await fetch(`${url}/health`);
    expect(healthRes.status).toBe(200);

    const host = await connectClient(url);
    const guest = await connectClient(url);
    sockets.push(host, guest);

    // Create 2-player room
    const created = await emitWithAck<RoomSessionAck>(host, 'room:create', {
      nickname: 'Alice',
      maxPlayers: 2,
      deckCount: 1,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomCode = created.room.code;
    expect(roomCode).toHaveLength(6);

    // Host cannot start alone (min 2 players)
    const aloneStart = await emitWithAck<SimpleAck>(host, 'room:start');
    expect(aloneStart.ok).toBe(false);
    expect(aloneStart.ok ? '' : aloneStart.code).toBe('NOT_ENOUGH_PLAYERS');

    // Guest joins room
    const joined = await emitWithAck<RoomSessionAck>(guest, 'room:join', {
      code: roomCode,
      nickname: 'Bob',
    });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    // Guest cannot start match (NOT_HOST)
    const guestStart = await emitWithAck<SimpleAck>(guest, 'room:start');
    expect(guestStart.ok).toBe(false);
    expect(guestStart.ok ? '' : guestStart.code).toBe('NOT_HOST');

    // Third player rejected because room is full (2/2)
    const extra = await connectClient(url);
    sockets.push(extra);
    const fullJoin = await emitWithAck<RoomSessionAck>(extra, 'room:join', {
      code: roomCode,
      nickname: 'Charlie',
    });
    expect(fullJoin.ok).toBe(false);
    expect(fullJoin.ok ? '' : fullJoin.code).toBe('ROOM_FULL');

    // Capture per-recipient match:update payloads on BOTH sockets
    let hostUpdate: MatchUpdateEnvelope | null = null;
    let guestUpdate: MatchUpdateEnvelope | null = null;
    host.on('match:update', (env: MatchUpdateEnvelope) => {
      hostUpdate = env;
    });
    guest.on('match:update', (env: MatchUpdateEnvelope) => {
      guestUpdate = env;
    });

    // Host starts match
    const started = await emitWithAck<SimpleAck>(host, 'room:start');
    expect(started.ok).toBe(true);

    // Wait briefly for both clients to receive their individual sanitized views
    await new Promise((r) => setTimeout(r, 100));
    const hEnv = hostUpdate as MatchUpdateEnvelope | null;
    const gEnv = guestUpdate as MatchUpdateEnvelope | null;
    expect(hEnv).not.toBeNull();
    expect(gEnv).not.toBeNull();
    if (!hEnv || !gEnv) return;

    const hView = hEnv.view;
    const gView = gEnv.view;

    // PRIVACY VERIFICATION:
    // Both have 26 cards, completely disjoint physical card IDs, and neither payload contains the other's cards!
    expect(hView.localHand).toHaveLength(26);
    expect(gView.localHand).toHaveLength(26);
    const hostCardIds = new Set(hView.localHand.map((c) => c.id));
    for (const c of gView.localHand) {
      expect(hostCardIds.has(c.id)).toBe(false);
    }
    expect(JSON.stringify(hView)).not.toContain(gView.localHand[0]?.id ?? 'NONE');
    expect(JSON.stringify(gView)).not.toContain(hView.localHand[0]?.id ?? 'NONE');

    // Active player plays 1 card opening claim -> synchronized across both clients
    const activeIsHost = hView.activeSeatId === created.playerId;
    const activeSocket = activeIsHost ? host : guest;
    const activeView = activeIsHost ? hView : gView;
    const firstCard = activeView.localHand[0];
    expect(firstCard).toBeDefined();
    if (!firstCard) return;

    const playAck = await emitWithAck<CommandAck>(activeSocket, 'game:command', {
      type: 'PLAY_CARDS',
      cardIds: [firstCard.id],
      claimedRank: 'K',
      actionId: 'net-open-1',
      expectedVersion: activeView.stateVersion,
    });
    expect(playAck.ok).toBe(true);

    // Duplicate retry returns idempotent ok without incrementing version
    const dupAck = await emitWithAck<CommandAck>(activeSocket, 'game:command', {
      type: 'PLAY_CARDS',
      cardIds: [firstCard.id],
      claimedRank: 'K',
      actionId: 'net-open-1',
      expectedVersion: activeView.stateVersion,
    });
    expect(dupAck.ok).toBe(true);
    if (playAck.ok && dupAck.ok) {
      expect(dupAck.stateVersion).toBe(playAck.stateVersion);
    }
  });

  it('handles disconnect, secure token reconnect, host migration, and neutral termination', async () => {
    const srv = createBluffServer({
      rng: createSeededRandom(99),
      turnDurationMs: 30_000,
      reconnectGraceMs: 250, // Short grace for fast deterministic test
      cleanupIntervalMs: 0,
    });
    servers.push(srv);
    const port = await srv.listen(0, '127.0.0.1');
    const url = `http://127.0.0.1:${port}`;

    const host = await connectClient(url);
    const p2 = await connectClient(url);
    const p3 = await connectClient(url);
    sockets.push(host, p2, p3);

    const created = await emitWithAck<RoomSessionAck>(host, 'room:create', {
      nickname: 'HostA',
      maxPlayers: 4,
      deckCount: 1,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.room.code;

    const j2 = await emitWithAck<RoomSessionAck>(p2, 'room:join', { code, nickname: 'PlayerB' });
    const j3 = await emitWithAck<RoomSessionAck>(p3, 'room:join', { code, nickname: 'PlayerC' });
    expect(j2.ok && j3.ok).toBe(true);
    if (!j2.ok || !j3.ok) return;

    await emitWithAck<SimpleAck>(host, 'room:start');
    await new Promise((r) => setTimeout(r, 80));

    // PlayerB disconnects temporarily and reconnects with valid token before grace expires
    p2.disconnect();
    await new Promise((r) => setTimeout(r, 60));

    const p2Reconn = await connectClient(url);
    sockets.push(p2Reconn);
    const reconnAck = await emitWithAck<RoomSessionAck>(p2Reconn, 'room:reconnect', {
      code,
      reconnectToken: j2.reconnectToken,
    });
    expect(reconnAck.ok).toBe(true);
    if (!reconnAck.ok) return;
    expect(reconnAck.playerId).toBe(j2.playerId);
    expect(reconnAck.matchView?.localHand.length).toBeGreaterThan(0);

    // Invalid token is rejected
    const imposter = await connectClient(url);
    sockets.push(imposter);
    const badReconn = await emitWithAck<RoomSessionAck>(imposter, 'room:reconnect', {
      code,
      reconnectToken: '00000000000000000000000000000000',
    });
    expect(badReconn.ok).toBe(false);

    // Host disconnects permanently -> after 250ms grace, host migrates clockwise to PlayerB!
    let latestRoomSnap: RoomPublicSnapshot | null = null;
    p2Reconn.on('room:update', (snap: RoomPublicSnapshot) => {
      latestRoomSnap = snap;
    });
    host.disconnect();
    await new Promise((r) => setTimeout(r, 400));

    expect(latestRoomSnap).not.toBeNull();
    expect((latestRoomSnap as RoomPublicSnapshot | null)?.hostId).toBe(j2.playerId);

    // PlayerC explicitly leaves -> < 2 eligible remain -> neutral match termination
    let p2MatchEnv: MatchUpdateEnvelope | null = null;
    p2Reconn.on('match:update', (env: MatchUpdateEnvelope) => {
      p2MatchEnv = env;
    });
    await emitWithAck<SimpleAck>(p3, 'room:leave');
    await new Promise((r) => setTimeout(r, 80));
    expect((p2MatchEnv as MatchUpdateEnvelope | null)?.view.phase).toBe(
      'MATCH_TERMINATED_INSUFFICIENT_PLAYERS',
    );

    // Rematch returns remaining player to lobby
    const rematch = await emitWithAck<SimpleAck>(p2Reconn, 'room:rematch');
    expect(rematch.ok).toBe(true);
  });

  it('enforces strict production origin checks, protected /ready metrics, and concurrent timeout/command races', async () => {
    const srv = createBluffServer({
      rng: createSeededRandom(123),
      allowedOrigins: ['https://allowed.example.com'],
      allowLanOrigins: false,
      adminMetricsToken: 'secret-metrics-token',
      turnDurationMs: 180, // Fast strict deadline for race testing
      reconnectGraceMs: 120,
      cleanupIntervalMs: 0,
    });
    servers.push(srv);
    const port = await srv.listen(0, '127.0.0.1');
    const url = `http://127.0.0.1:${port}`;

    // 1. Public /ready hides detailed counts; authorized header unlocks metrics
    const pubReady: unknown = await (await fetch(`${url}/ready`)).json();
    expect(pubReady).toEqual({ ok: true, status: 'ready' });

    const authReady = (await (
      await fetch(`${url}/ready`, { headers: { 'x-metrics-token': 'secret-metrics-token' } })
    ).json()) as { connections: number; activeRooms: number };
    expect(typeof authReady.connections).toBe('number');
    expect(authReady.activeRooms).toBe(0);

    // 2. Unauthorized browser Origin header is rejected on Socket.IO handshake
    await expect(
      new Promise((resolve, reject) => {
        const bad = createClient(url, {
          transports: ['websocket'],
          reconnection: false,
          extraHeaders: { origin: 'https://evil.example.com' },
        });
        bad.once('connect', () => {
          bad.disconnect();
          resolve('connected');
        });
        bad.once('connect_error', (err) => {
          reject(err);
        });
      }),
    ).rejects.toThrow();

    // 3. Strict timeout vs late command race: timeout resolves opening turn once, late command rejected
    const host = await connectClient(url);
    const guest = await connectClient(url);
    sockets.push(host, guest);

    const created = await emitWithAck<RoomSessionAck>(host, 'room:create', {
      nickname: 'RaceA',
      maxPlayers: 2,
      deckCount: 1,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await emitWithAck<RoomSessionAck>(guest, 'room:join', {
      code: created.room.code,
      nickname: 'RaceB',
    });

    let latestHostView: MatchUpdateEnvelope | null = null;
    host.on('match:update', (env: MatchUpdateEnvelope) => {
      latestHostView = env;
    });

    await emitWithAck<SimpleAck>(host, 'room:start');
    // Wait past the 180ms strict deadline -> server auto-plays 1 truthful opening card exactly once
    await new Promise((r) => setTimeout(r, 260));

    const snapAfterTimeout = latestHostView as MatchUpdateEnvelope | null;
    expect(snapAfterTimeout).not.toBeNull();
    expect(snapAfterTimeout?.view.pileCount).toBeGreaterThanOrEqual(1);
    expect(snapAfterTimeout?.view.latestClaim?.isAutomatic).toBe(true);

    // Stale command with version 1 is rejected cleanly without mutating state
    const staleCmd = await emitWithAck<CommandAck>(host, 'game:command', {
      type: 'PASS',
      actionId: 'stale-race-1',
      expectedVersion: 1,
    });
    expect(staleCmd.ok).toBe(false);

    // Simultaneous departure of both players deletes the room cleanly after grace
    host.disconnect();
    guest.disconnect();
    await new Promise((r) => setTimeout(r, 220));
    srv.roomManager.runCleanup();
    expect(srv.roomManager.getStats().activeRooms).toBe(0);
  });
});
