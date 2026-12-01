import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const M7_DIR =
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m7-multiplayer';

test.describe('M7 — Real Multi-Client Online Multiplayer Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(M7_DIR, { recursive: true });
  });

  test('runs 2 independent browser contexts through Create -> Join -> Lobby QR -> Live Synchronized Match -> Privacy -> Reconnect', async ({
    browser,
  }) => {
    const hostCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });

    const hostPage = await hostCtx.newPage();
    const guestPage = await guestCtx.newPage();

    const errors: string[] = [];
    hostPage.on('pageerror', (e) => errors.push(`host: ${e.message}`));
    guestPage.on('pageerror', (e) => errors.push(`guest: ${e.message}`));

    // 1. Host creates a real private 2-player room on the Socket.IO server
    await hostPage.goto('/create', { waitUntil: 'networkidle' });
    await hostPage.getByLabel(/Your nickname/i).fill('Alice');
    await hostPage.getByRole('button', { name: '2', exact: true }).click();
    await hostPage.getByRole('button', { name: /Create Room/i }).click();

    await expect(hostPage.getByTestId('waiting-lobby-screen')).toBeVisible({ timeout: 8000 });
    const roomCode = (await hostPage.getByTestId('lobby-room-code').textContent())?.trim() ?? '';
    expect(roomCode).toMatch(/^[A-Z0-9]{6}$/);

    // Host cannot start alone (Start Game disabled until 2nd player joins)
    await expect(hostPage.getByRole('button', { name: /Start Game/i })).toBeDisabled();

    // 2. Guest opens invite link `/join?code=XXXXXX` in an independent browser context
    await guestPage.goto(`/join?code=${roomCode}`, { waitUntil: 'networkidle' });
    await guestPage.getByLabel(/Your nickname/i).fill('Bob');
    await guestPage.getByRole('button', { name: /Join Room/i }).click();

    await expect(guestPage.getByTestId('waiting-lobby-screen')).toBeVisible({ timeout: 8000 });
    await expect(hostPage.getByText('Bob')).toBeVisible({ timeout: 5000 });
    await hostPage.screenshot({ path: path.join(M7_DIR, '01-host-lobby-2players.png') });

    // Host opens local QR modal
    await hostPage.getByRole('button', { name: /QR Code/i }).click();
    await expect(hostPage.getByRole('img', { name: /QR code for room/i })).toBeVisible();
    await hostPage.keyboard.press('Escape');

    // 3. Switch both clients to phone landscape and Host clicks Start Game
    await hostPage.setViewportSize({ width: 844, height: 390 });
    await guestPage.setViewportSize({ width: 844, height: 390 });
    await hostPage.getByRole('button', { name: /Start Game/i }).click();

    // Both independent clients transition into live GameArena simultaneously
    await expect(hostPage.getByTestId('game-arena')).toBeVisible({ timeout: 8000 });
    await expect(guestPage.getByTestId('game-arena')).toBeVisible({ timeout: 8000 });
    await expect(hostPage.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });
    await expect(guestPage.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });

    // Both clients have 26 cards and ZERO MOCK badges
    await expect(hostPage.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '26');
    await expect(guestPage.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '26');
    await expect(hostPage.getByText(/^MOCK$/)).toHaveCount(0);
    await expect(guestPage.getByText(/^MOCK$/)).toHaveCount(0);

    // PRIVACY VERIFICATION: Host and Guest physical card IDs are 100% disjoint!
    const hostIds = await hostPage
      .locator('[data-card-id]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-card-id') ?? ''));
    const guestIds = await guestPage
      .locator('[data-card-id]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-card-id') ?? ''));
    expect(hostIds).toHaveLength(26);
    expect(guestIds).toHaveLength(26);
    const hostIdSet = new Set(hostIds);
    for (const gid of guestIds) {
      expect(hostIdSet.has(gid)).toBe(false);
    }

    await hostPage.screenshot({ path: path.join(M7_DIR, '02-host-live-arena.png') });
    await guestPage.screenshot({ path: path.join(M7_DIR, '03-guest-live-arena.png') });

    // 4. Determine which real client was randomly selected as first seat and play 1 card
    const hostHasTurn = await hostPage.getByText(/Your turn/i).isVisible();
    const activePage = hostHasTurn ? hostPage : guestPage;
    const waitingPage = hostHasTurn ? guestPage : hostPage;

    await activePage.locator('[data-card-id]').first().click({ position: { x: 10, y: 20 } });
    await activePage.getByRole('button', { name: /Play 1 Card/i }).click();
    await expect(activePage.getByRole('dialog', { name: /Claim Your Cards/i })).toBeVisible();
    await activePage.getByRole('radio', { name: 'K' }).click();
    await activePage.getByRole('button', { name: /Confirm · 1 King/i }).click();

    // Active player's hand drops 26 -> 25 and waiting player sees Call Bluff + Pile: 1 card!
    await expect(activePage.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '25', {
      timeout: 5000,
    });
    await expect(waitingPage.getByRole('button', { name: /Call Bluff/i })).toBeVisible({
      timeout: 5000,
    });
    await waitingPage.screenshot({ path: path.join(M7_DIR, '04-synchronized-turn-challenge.png') });

    // 5. Waiting player reloads the page -> secure sessionStorage reconnect restores exact seat & 26-card hand!
    await waitingPage.reload({ waitUntil: 'networkidle' });
    await expect(waitingPage.getByTestId('game-arena')).toBeVisible({ timeout: 8000 });
    await expect(waitingPage.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });
    await expect(waitingPage.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '26');
    await expect(waitingPage.getByRole('button', { name: /Call Bluff/i })).toBeVisible({
      timeout: 5000,
    });

    // Clean exit
    await hostCtx.close();
    await guestCtx.close();
    expect(errors).toEqual([]);
  });
});
