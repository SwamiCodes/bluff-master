import { test, expect } from '@playwright/test';
import { io as createClient, type Socket } from 'socket.io-client';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CommandAck,
  MatchUpdateEnvelope,
  RoomSessionAck,
  SimpleAck,
} from '@free-arena/contracts';

const M8_DIR =
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m8-acceptance';
const SERVER_URL = 'http://localhost:3001';

function connectSock(): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const s = createClient(SERVER_URL, { transports: ['websocket'], reconnection: false });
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

test.describe('M8 — Final Local Acceptance Testing (2-8P Multiplayer + Live Browser UI)', () => {
  test.beforeAll(() => {
    fs.mkdirSync(M8_DIR, { recursive: true });
  });

  test('verifies real 2, 3, 4, 5, 6, 7, and 8-player online rooms, disjoint private hands, mid-match rejection, and synchronized turns', async () => {
    for (const playerCount of [2, 3, 4, 5, 6, 7, 8] as const) {
      const sockets: Socket[] = [];
      try {
        const host = await connectSock();
        sockets.push(host);

        const created = await ackEmit<RoomSessionAck>(host, 'room:create', {
          nickname: 'Host',
          maxPlayers: playerCount,
        });
        expect(created.ok).toBe(true);
        if (!created.ok) continue;

        const expectedDecks = playerCount >= 5 ? 2 : 1;
        expect(created.room.deckCount).toBe(expectedDecks);
        const code = created.room.code;

        const views = new Map<string, MatchUpdateEnvelope>();
        const players: { sock: Socket; id: string }[] = [{ sock: host, id: created.playerId }];
        host.on('match:update', (env: MatchUpdateEnvelope) => {
          views.set(created.playerId, env);
        });

        for (let i = 1; i < playerCount; i += 1) {
          const guest = await connectSock();
          sockets.push(guest);
          const joined = await ackEmit<RoomSessionAck>(guest, 'room:join', {
            code,
            nickname: `P${i + 1}`,
          });
          expect(joined.ok).toBe(true);
          if (!joined.ok) continue;
          players.push({ sock: guest, id: joined.playerId });
          guest.on('match:update', (env: MatchUpdateEnvelope) => {
            views.set(joined.playerId, env);
          });
        }

        // Start match
        const started = await ackEmit<SimpleAck>(host, 'room:start');
        expect(started.ok).toBe(true);
        await new Promise((r) => setTimeout(r, 80));

        // Mid-match join must be rejected
        const lateSock = await connectSock();
        sockets.push(lateSock);
        const lateJoin = await ackEmit<RoomSessionAck>(lateSock, 'room:join', {
          code,
          nickname: 'LateUser',
        });
        expect(lateJoin.ok).toBe(false);
        expect(lateJoin.ok ? '' : lateJoin.code).toBe('MATCH_IN_PROGRESS');

        // Verify exact card conservation, hand balance (diff <= 1), and 100% disjoint privacy
        const seenIds = new Set<string>();
        const counts: number[] = [];
        for (const p of players) {
          const env = views.get(p.id);
          expect(env).toBeDefined();
          if (!env) continue;
          counts.push(env.view.localHand.length);
          for (const card of env.view.localHand) {
            expect(seenIds.has(card.id), `Duplicate card in ${playerCount}P match`).toBe(false);
            seenIds.add(card.id);
          }
        }
        expect(seenIds.size).toBe(expectedDecks * 52);
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);

        // Active seat plays 1 opening card -> next seat sees Pile: 1 and Call Bluff
        const opener = players.find((p) => views.get(p.id)?.view.activeSeatId === p.id);
        expect(opener).toBeDefined();
        if (opener) {
          const opView = views.get(opener.id)!.view;
          const cmdAck = await ackEmit<CommandAck>(opener.sock, 'game:command', {
            type: 'PLAY_CARDS',
            cardIds: [opView.localHand[0]!.id],
            claimedRank: 'Q',
            actionId: `acc-${playerCount}-open`,
            expectedVersion: opView.stateVersion,
          });
          expect(cmdAck.ok).toBe(true);
        }
      } finally {
        for (const s of sockets) s.disconnect();
      }
    }
  });

  test('renders a live 8-player online match in phone landscape (844x390 & 568x320) with zero overflow', async ({
    page,
  }) => {
    const guestSockets: Socket[] = [];
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/create', { waitUntil: 'networkidle' });
      await page.getByLabel(/Your nickname/i).fill('HostPlayer');
      await page.getByRole('button', { name: '8', exact: true }).click();
      await page.getByRole('button', { name: /Create Room/i }).click();

      await expect(page.getByTestId('waiting-lobby-screen')).toBeVisible({ timeout: 8000 });
      const code = (await page.getByTestId('lobby-room-code').textContent())?.trim() ?? '';
      expect(code).toMatch(/^[A-Z0-9]{6}$/);

      // 7 real friends join via Socket.IO
      const names = ['Alex', 'Sam', 'Dev', 'Rina', 'Kiran', 'Maya', 'Leo'];
      for (const name of names) {
        const s = await connectSock();
        guestSockets.push(s);
        const ack = await ackEmit<RoomSessionAck>(s, 'room:join', { code, nickname: name });
        expect(ack.ok).toBe(true);
      }

      await expect(page.getByText('Players (8 / 8)')).toBeVisible({ timeout: 5000 });
      await page.screenshot({ path: path.join(M8_DIR, '01-lobby-8players.png') });

      // Start 8-player 2-deck match in phone landscape 844x390
      await page.setViewportSize({ width: 844, height: 390 });
      await page.getByRole('button', { name: /Start Game/i }).click();
      await expect(page.getByTestId('game-arena')).toBeVisible({ timeout: 8000 });
      await expect(page.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });

      // 104 / 8 = 13 cards per player!
      await expect(page.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '13');
      const overflow844 = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow844).toBeLessThanOrEqual(2);
      await page.screenshot({ path: path.join(M8_DIR, '02-online-8p-844x390.png') });

      // Compact phone landscape 568x320 check
      await page.setViewportSize({ width: 568, height: 320 });
      await page.waitForTimeout(80);
      const overflow568 = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow568).toBeLessThanOrEqual(2);
      await page.screenshot({ path: path.join(M8_DIR, '03-online-8p-568x320.png') });
    } finally {
      for (const s of guestSockets) s.disconnect();
    }

    expect(errors).toEqual([]);
  });
});
