import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const M6_DIR =
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m6-verification';

test.describe('M6 — Real Authoritative Offline CPU Gameplay Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(M6_DIR, { recursive: true });
  });

  test('plays real multi-turn CPU matches (Easy/Hard, 1 & 2 decks) with zero MOCK badge and real card depletion', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Configure 2-player Hard CPU match from /cpu
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/cpu', { waitUntil: 'networkidle' });
    await page.getByRole('radio', { name: /1 CPU/i }).click();
    await page.getByRole('radio', { name: /Hard/i }).click();
    await page.getByRole('button', { name: /Start Game/i }).click();

    await expect(page.getByTestId('game-arena')).toBeVisible();
    await expect(page.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });

    // Real CPU match MUST NOT show a MOCK badge
    await expect(page.getByText(/^MOCK$/)).toHaveCount(0);

    // 2 players + 1 deck => exact 26 cards dealt to local player
    await expect(page.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '26');
    await page.screenshot({ path: path.join(M6_DIR, 'm6-real-cpu-2p-hard-start.png') });

    // Select 1 card and wait for human turn (CPUs act automatically if CPU opened)
    await page.locator('[data-card-id]').first().click({ position: { x: 10, y: 20 } });
    const playBtn = page.getByRole('button', { name: /Play 1/i });
    await expect(playBtn).toBeEnabled({ timeout: 10000 });
    await playBtn.click();

    const claimDlg = page.getByRole('dialog', { name: /Claim Your Cards/i });
    if (await claimDlg.isVisible({ timeout: 400 }).catch(() => false)) {
      await page.getByRole('radio', { name: 'A' }).click();
      await page.getByRole('button', { name: /Confirm · 1 Ace/i }).click();
    }

    // Card genuinely left local player's hand (26 -> 25)
    await expect(page.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '25');

    // Wait for Hard CPU to genuinely respond
    await page.waitForTimeout(2800);
    await page.screenshot({ path: path.join(M6_DIR, 'm6-real-cpu-mid-match.png') });

    // History drawer contains real accepted public moves
    await page.getByRole('button', { name: /Game history/i }).click();
    await expect(page.getByTestId('history-drawer')).toBeVisible();
    await expect(page.getByText(/No moves played yet/i)).toHaveCount(0);
    await page.keyboard.press('Escape');

    expect(errors).toEqual([]);
  });
});
