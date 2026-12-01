import { monitorEventLoopDelay } from 'node:perf_hooks';
import { io as createClient, type Socket } from 'socket.io-client';
import type {
  CommandAck,
  CpuDifficulty,
  DeckCount,
  MatchUpdateEnvelope,
  RoomSessionAck,
  SimpleAck,
} from '@free-arena/contracts';
import {
  applyCommand,
  createMatch,
  createSeededRandom,
  projectSanitizedView,
} from '@free-arena/game-core';
import { decideCpuCommand } from '@free-arena/cpu';
import { createBluffServer } from '../src/server.js';

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return Number((sorted[idx] ?? 0).toFixed(2));
}

function runCpuMatrix(
  label: string,
  difficulties: readonly CpuDifficulty[],
  deckCount: DeckCount,
  sampleSize: number,
  seedBase: number,
) {
  const wins = difficulties.map(() => 0);
  let unfinished = 0;
  let totalTurns = 0;
  const decisionTimes: number[] = [];

  for (let i = 0; i < sampleSize; i += 1) {
    // Rotate seat order every match to balance starting positions cleanly
    const rotated = difficulties.map((_, idx) => difficulties[(idx + i) % difficulties.length]!);
    const rng = createSeededRandom(seedBase + i);
    let { state } = createMatch(
      {
        matchId: `m8-${label}-${i}`,
        mode: 'cpu',
        roomCode: null,
        deckCount,
        seats: rotated.map((d, idx) => ({
          id: `p${idx + 1}`,
          name: `${d}-${idx}`,
          isLocal: idx === 0,
          isHost: idx === 0,
          connection: 'cpu',
        })),
      },
      rng,
      1000,
    );

    let now = 2000;
    let turns = 0;
    while (
      turns < 450 &&
      state.phase !== 'MATCH_FINISHED' &&
      state.phase !== 'MATCH_TERMINATED_INSUFFICIENT_PLAYERS'
    ) {
      const actorId = state.activeSeatId;
      if (!actorId) break;
      const seatIdx = state.seats.findIndex((s) => s.id === actorId);
      const diff = rotated[seatIdx] ?? 'medium';
      const view = projectSanitizedView(state, actorId, now);
      const t0 = performance.now();
      const cmd = decideCpuCommand({ view, difficulty: diff, turnId: state.turnId }, rng);
      decisionTimes.push(performance.now() - t0);
      const res = applyCommand(state, { ...cmd, actorId }, now);
      if (!res.ok) break;
      state = res.state;
      turns += 1;
      now += 1000;
    }

    totalTurns += turns;
    if (state.winnerId) {
      const winSeatIdx = state.seats.findIndex((s) => s.id === state.winnerId);
      const origIdx = (winSeatIdx + i) % difficulties.length;
      if (wins[origIdx] !== undefined) wins[origIdx] += 1;
    } else {
      unfinished += 1;
    }
  }

  decisionTimes.sort((a, b) => a - b);
  const avgMs = decisionTimes.reduce((s, v) => s + v, 0) / Math.max(1, decisionTimes.length);
  return {
    label,
    deckCount,
    sampleSize,
    seats: difficulties,
    winsBySeat: wins,
    unfinished,
    avgTurns: Number((totalTurns / sampleSize).toFixed(1)),
    avgDecisionMs: Number(avgMs.toFixed(4)),
    p95DecisionMs: percentile(decisionTimes, 0.95),
    maxDecisionMs: Number((decisionTimes[decisionTimes.length - 1] ?? 0).toFixed(3)),
  };
}

function connectSocket(url: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const s = createClient(url, { transports: ['websocket'], reconnection: false });
    s.once('connect', () => resolve(s));
    s.once('connect_error', reject);
  });
}

function ackEmit<T>(s: Socket, ev: string, payload?: unknown): Promise<T> {
  return new Promise((resolve) => {
    if (payload === undefined) s.emit(ev, (a: T) => resolve(a));
    else s.emit(ev, payload, (a: T) => resolve(a));
  });
}

async function runLoadTier(targetUsers: number) {
  const eld = monitorEventLoopDelay({ resolution: 10 });
  eld.enable();

  const srv = createBluffServer({
    maxRooms: 80,
    maxConnections: 250,
    turnDurationMs: 30_000,
    reconnectGraceMs: 80,
    cleanupIntervalMs: 0,
  });
  const port = await srv.listen(0, '127.0.0.1');
  const url = `http://127.0.0.1:${port}`;

  // Distribute across realistic 2P, 4P, and 8P rooms totaling ~targetUsers
  const roomSizes: number[] = [];
  let remaining = targetUsers;
  const pattern = [4, 2, 8, 4, 2];
  let idx = 0;
  while (remaining >= 2) {
    const pick = Math.min(remaining, pattern[idx % pattern.length] ?? 4);
    if (remaining - pick === 1) {
      roomSizes.push(remaining);
      remaining = 0;
    } else {
      roomSizes.push(pick);
      remaining -= pick;
    }
    idx += 1;
  }

  const allSockets: Socket[] = [];
  const ackLatencies: number[] = [];
  const memBefore = process.memoryUsage();

  for (let r = 0; r < roomSizes.length; r += 1) {
    const size = roomSizes[r] ?? 4;
    const host = await connectSocket(url);
    allSockets.push(host);
    const t0 = performance.now();
    const created = await ackEmit<RoomSessionAck>(host, 'room:create', {
      nickname: `H${r}`,
      maxPlayers: size,
      deckCount: size >= 5 ? 2 : 1,
    });
    ackLatencies.push(performance.now() - t0);
    if (!created.ok) throw new Error(`Create failed: ${created.message}`);
    const code = created.room.code;

    const roomMembers: {
      sock: Socket;
      playerId: string;
      token: string;
      lastView: MatchUpdateEnvelope | null;
    }[] = [{ sock: host, playerId: created.playerId, token: created.reconnectToken, lastView: null }];
    host.on('match:update', (env: MatchUpdateEnvelope) => {
      const m0 = roomMembers[0];
      if (m0) m0.lastView = env;
    });

    for (let p = 1; p < size; p += 1) {
      const guest = await connectSocket(url);
      allSockets.push(guest);
      const tJoin = performance.now();
      const joined = await ackEmit<RoomSessionAck>(guest, 'room:join', {
        code,
        nickname: `P${r}_${p}`,
      });
      ackLatencies.push(performance.now() - tJoin);
      if (!joined.ok) throw new Error(`Join failed: ${joined.message}`);
      const slot = {
        sock: guest,
        playerId: joined.playerId,
        token: joined.reconnectToken,
        lastView: null as MatchUpdateEnvelope | null,
      };
      guest.on('match:update', (env: MatchUpdateEnvelope) => {
        slot.lastView = env;
      });
      roomMembers.push(slot);
    }

    const tStart = performance.now();
    await ackEmit<SimpleAck>(host, 'room:start');
    ackLatencies.push(performance.now() - tStart);

    // Execute 2 real turns (opening play + pass/challenge) in each room
    await new Promise((res) => setTimeout(res, 15));
    const opener = roomMembers.find((m) => m.lastView && m.lastView.view.activeSeatId === m.playerId);
    if (opener?.lastView && opener.lastView.view.localHand[0]) {
      const tPlay = performance.now();
      await ackEmit<CommandAck>(opener.sock, 'game:command', {
        type: 'PLAY_CARDS',
        cardIds: [opener.lastView.view.localHand[0].id],
        claimedRank: 'K',
        actionId: `play-${r}`,
        expectedVersion: opener.lastView.view.stateVersion,
      });
      ackLatencies.push(performance.now() - tPlay);
    }

    await new Promise((res) => setTimeout(res, 15));
    const responder = roomMembers.find(
      (m) => m.lastView && m.lastView.view.activeSeatId === m.playerId,
    );
    if (responder?.lastView) {
      const tResp = performance.now();
      await ackEmit<CommandAck>(responder.sock, 'game:command', {
        type: r % 2 === 0 ? 'CALL_BLUFF' : 'PASS',
        actionId: `resp-${r}`,
        expectedVersion: responder.lastView.view.stateVersion,
      });
      ackLatencies.push(performance.now() - tResp);
    }
  }

  const peakStats = srv.roomManager.getStats();
  const memPeak = process.memoryUsage();

  for (const s of allSockets) s.disconnect();
  await new Promise((res) => setTimeout(res, 250));
  srv.roomManager.runCleanup();
  const afterStats = srv.roomManager.getStats();

  eld.disable();
  await srv.close();

  ackLatencies.sort((a, b) => a - b);
  return {
    targetUsers,
    actualConnections: allSockets.length,
    peakRooms: peakStats.activeRooms,
    afterCleanupRooms: afterStats.activeRooms,
    afterCleanupSessions: afterStats.activeSessions,
    rssBeforeMb: Number((memBefore.rss / 1024 / 1024).toFixed(1)),
    rssPeakMb: Number((memPeak.rss / 1024 / 1024).toFixed(1)),
    heapPeakMb: Number((memPeak.heapUsed / 1024 / 1024).toFixed(1)),
    eventLoopP95Ms: Number((eld.percentile(95) / 1e6).toFixed(2)),
    ackCount: ackLatencies.length,
    p50AckMs: percentile(ackLatencies, 0.5),
    p95AckMs: percentile(ackLatencies, 0.95),
    p99AckMs: percentile(ackLatencies, 0.99),
  };
}

async function main() {
  const cpuBenchmarks = [
    runCpuMatrix('Easy vs Medium (1D)', ['easy', 'medium'], 1, 200, 1000),
    runCpuMatrix('Easy vs Hard (1D)', ['easy', 'hard'], 1, 200, 2000),
    runCpuMatrix('Medium vs Hard (1D)', ['medium', 'hard'], 1, 200, 3000),
    runCpuMatrix('Medium vs Hard (2D)', ['medium', 'hard'], 2, 100, 4000),
    runCpuMatrix('Mixed 3P (H/M/E, 1D)', ['hard', 'medium', 'easy'], 1, 100, 5000),
    runCpuMatrix('Mixed 4P (H/M/E/E, 2D)', ['hard', 'medium', 'easy', 'easy'], 2, 100, 6000),
  ];

  const loadTiers = [];
  for (const users of [25, 50, 100, 150]) {
    loadTiers.push(await runLoadTier(users));
  }

  console.log(JSON.stringify({ cpuBenchmarks, loadTiers }, null, 2));
}

void main();
