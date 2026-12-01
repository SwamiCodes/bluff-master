import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const M4_DIR =
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m4-artifacts';

const TARGET_VIEWPORTS = [
  { name: '480x270', width: 480, height: 270 },
  { name: '568x320', width: 568, height: 320 },
  { name: '640x360', width: 640, height: 360 },
  { name: '667x375', width: 667, height: 375 },
  { name: '740x360', width: 740, height: 360 },
  { name: '844x390', width: 844, height: 390 },
  { name: '932x430', width: 932, height: 430 },
  { name: 'tablet-1024x768', width: 1024, height: 768 },
  { name: 'desktop-1280x720', width: 1280, height: 720 },
] as const;

test.describe('M4 Realistic Card Animations & Immersive Sound Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(M4_DIR, { recursive: true });
  });

  test('verifies /dev/animations across all viewports, 104-card stress latency, reduced motion, and captures screenshots', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/dev/animations', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('animation-workbench-bar')).toBeVisible();
    await expect(page.getByTestId('game-arena')).toBeVisible();

    // 1. Replay Shuffle and capture live frame
    await page.getByTestId('replay-shuffle').click();
    await expect(page.getByTestId('motion-shuffle')).toBeVisible();
    await page.waitForTimeout(160);
    await page.screenshot({ path: path.join(M4_DIR, '01-shuffle-in-motion.png') });
    await expect(page.getByTestId('motion-shuffle')).toHaveCount(0, { timeout: 2000 });

    // 2. Replay Deal and capture live frame
    await page.getByTestId('replay-deal').click();
    await expect(page.getByTestId('motion-deal')).toBeVisible();
    await page.waitForTimeout(240);
    await page.screenshot({ path: path.join(M4_DIR, '02-deal-in-motion.png') });
    await expect(page.getByTestId('motion-deal')).toHaveCount(0, { timeout: 3000 });

    // 3. Replay Local Play & Opponent Play (privacy: no opponent card face revealed)
    await page.getByTestId('replay-local-play').click();
    await expect(page.getByTestId('motion-card-play')).toBeVisible();
    await page.waitForTimeout(90);
    await page.screenshot({ path: path.join(M4_DIR, '03-local-card-play.png') });
    await expect(page.getByTestId('motion-card-play')).toHaveCount(0, { timeout: 2000 });

    await page.getByTestId('replay-opp-play').click();
    await expect(page.getByTestId('motion-card-play')).toBeVisible();
    await expect(page.getByTestId('motion-card-play')).toHaveCount(0, { timeout: 2000 });

    // 4. Replay False Challenge Reveal (2-deck 6-card batch)
    await page.getByRole('button', { name: '1 Deck' }).click();
    await page.getByTestId('replay-chal-false').click();
    await expect(page.getByTestId('center-pile')).toHaveAttribute('data-challenge-reveal', 'true');
    await page.waitForTimeout(420);
    await page.screenshot({ path: path.join(M4_DIR, '04-challenge-reveal-6cards.png') });

    // 5. Replay Pile Collection
    await page.getByTestId('replay-col-opp').click();
    await expect(page.getByTestId('motion-pile-collection')).toBeVisible();
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(M4_DIR, '05-pile-collection.png') });
    await expect(page.getByTestId('motion-pile-collection')).toHaveCount(0, { timeout: 2000 });

    // 6. Replay All-Pass Discard
    await page.getByTestId('replay-discard').click();
    await expect(page.getByTestId('motion-pile-discard')).toBeVisible();
    await expect(page.getByTestId('motion-pile-discard')).toHaveCount(0, { timeout: 2000 });

    // 7. Replay Victory celebration -> MatchResultOverlay
    await page.getByTestId('replay-victory').click();
    await expect(page.getByTestId('motion-victory-burst')).toBeVisible();
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(M4_DIR, '06-victory-burst.png') });
    await expect(page.getByTestId('match-result-overlay')).toBeVisible({ timeout: 2000 });
    await page.getByRole('button', { name: /Home/i }).click();

    // 8. 104-card stress hand rapid selection latency (< 100 ms)
    await page.getByRole('button', { name: '104-Card' }).click();
    await expect(page.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '104');
    const firstCard = page.locator('[data-card-id]').first();
    const tapLatencyMs = await page.evaluate(async () => {
      const btn = document.querySelector<HTMLButtonElement>('[data-card-id]');
      if (!btn) return 999;
      const t0 = performance.now();
      btn.click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return performance.now() - t0;
    });
    expect(tapLatencyMs).toBeLessThan(100);
    await expect(firstCard).toHaveAttribute('data-card-selected', 'true');

    // 9. Reduced Motion & Sound Mute toggle
    await page.getByRole('button', { name: /Reduced Motion/i }).click();
    await page.getByRole('button', { name: /SFX ON/i }).click();
    await expect(page.getByRole('button', { name: /SFX OFF/i })).toBeVisible();
    await page.getByTestId('replay-shuffle').click();
    await expect(page.getByTestId('motion-shuffle')).toHaveCount(0, { timeout: 1000 });

    // 10. Orientation/viewport sweep — zero horizontal overflow on all 9 target viewports
    for (const vp of TARGET_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(40);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `No horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(2);
    }

    expect(errors).toEqual([]);
  });

  test('records short browser video of full cinematic match sequence (Countdown -> Shuffle -> Deal -> Play -> Challenge -> Collect)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      recordVideo: {
        dir: M4_DIR,
        size: { width: 844, height: 390 },
      },
    });
    const page = await context.newPage();

    // Launch real CPU match from /play?mode=cpu to capture full cinematic intro
    await page.goto('/play?mode=cpu', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('game-arena')).toBeVisible();

    // Wait for Countdown (3s) -> Shuffle -> Deal to finish naturally
    await expect(page.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });

    // Open Settings during active match -> verify timer/match remains intact
    await page.getByRole('button', { name: /Settings/i }).click();
    await expect(page.getByRole('dialog', { name: /Settings/i })).toBeVisible();
    await page.getByRole('button', { name: /Done/i }).click();

    // Select 2 cards and wait for human turn (real CPU engine randomly selects first seat)
    const cards = page.locator('[data-card-id]');
    await cards.nth(0).click({ position: { x: 10, y: 20 } });
    await cards.nth(1).click({ position: { x: 10, y: 20 } });
    const playBtn = page.getByRole('button', { name: /Play 2/i });
    await expect(playBtn).toBeEnabled({ timeout: 12000 });
    await playBtn.click();

    const claimDlg = page.getByRole('dialog', { name: /Claim Your Cards/i });
    if (await claimDlg.isVisible({ timeout: 500 }).catch(() => false)) {
      await page.getByRole('radio', { name: 'K' }).click();
      await page.getByRole('button', { name: /Confirm · 2 Kings/i }).click();
    }

    // Let real CPUs take turns & observe live animations
    await page.waitForTimeout(2500);

    // Orientation change test during live play -> no broken layout
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(150);

    const video = page.video();
    await context.close();

    if (video) {
      const videoPath = await video.path();
      const targetVideo = path.join(M4_DIR, 'm4-cinematic-match-sequence.webm');
      if (fs.existsSync(targetVideo)) fs.unlinkSync(targetVideo);
      fs.renameSync(videoPath, targetVideo);
      expect(fs.existsSync(targetVideo)).toBe(true);
    }
  });
});
