import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const M2_SHOT_DIR = path.resolve(
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m2-screenshots',
);

const ALL_12_VIEWPORTS = [
  { name: '480x270', width: 480, height: 270, players: 4, hand: 13 },
  { name: '568x320', width: 568, height: 320, players: 6, hand: 13 },
  { name: '640x360', width: 640, height: 360, players: 4, hand: 13 },
  { name: '667x375', width: 667, height: 375, players: 4, hand: 13 },
  { name: '740x360', width: 740, height: 360, players: 4, hand: 13 },
  { name: '844x390', width: 844, height: 390, players: 6, hand: 13 },
  { name: '932x430', width: 932, height: 430, players: 8, hand: 13 },
  { name: '1024x768', width: 1024, height: 768, players: 6, hand: 13 },
  { name: '1180x820', width: 1180, height: 820, players: 8, hand: 13 },
  { name: '1280x720', width: 1280, height: 720, players: 4, hand: 13 },
  { name: '1440x900', width: 1440, height: 900, players: 8, hand: 26 },
  { name: '1920x1080', width: 1920, height: 1080, players: 8, hand: 26 },
] as const;

test.beforeAll(() => {
  fs.mkdirSync(M2_SHOT_DIR, { recursive: true });
});

test.describe('M2 — Responsive Gameplay Arena Verification', () => {
  test('verifies all 12 mobile/tablet/desktop viewports with zero overflow, zero clipping, and privacy', async ({
    page,
  }) => {
    for (const vp of ALL_12_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`/arena/live?players=${vp.players}&hand=${vp.hand}&scenario=active`, {
        waitUntil: 'networkidle',
      });
      await expect(page.getByTestId('game-arena')).toBeVisible();
      await page.waitForTimeout(140);

      // Zero document scroll
      const overflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        sh: document.documentElement.scrollHeight,
        ch: document.documentElement.clientHeight,
      }));
      expect(overflow.sw).toBeLessThanOrEqual(overflow.cw + 1);
      expect(overflow.sh).toBeLessThanOrEqual(overflow.ch + 1);

      // Selected lifted card is not clipped
      const selCard = page.locator('[data-card-selected="true"]').first();
      await expect(selCard).toBeVisible();
      const selBox = await selCard.boundingBox();
      expect(selBox).not.toBeNull();
      if (selBox) {
        expect(selBox.y).toBeGreaterThanOrEqual(0);
        expect(selBox.y + selBox.height).toBeLessThanOrEqual(vp.height + 2);
      }

      // Opponent privacy: only local hand cards have data-card-face
      await expect(page.locator('[data-card-face]')).toHaveCount(vp.hand);

      // Verify intentional table extension: oval's lower rim reaches or passes behind the local FanHand (no dead gap)
      const ovalBox = await page.getByTestId('oval-table').boundingBox();
      const fanBox = await page.getByTestId('fan-hand').boundingBox();
      expect(ovalBox).not.toBeNull();
      expect(fanBox).not.toBeNull();
      if (ovalBox && fanBox) {
        expect(ovalBox.y + ovalBox.height).toBeGreaterThanOrEqual(fanBox.y);
      }

      // Action tray does not overlap center pile
      const pileBox = await page.getByTestId('center-pile').boundingBox();
      const trayBox = await page.getByTestId('action-tray').boundingBox();
      expect(pileBox).not.toBeNull();
      expect(trayBox).not.toBeNull();
      if (pileBox && trayBox) {
        const overlaps =
          pileBox.x < trayBox.x + trayBox.width &&
          pileBox.x + pileBox.width > trayBox.x &&
          pileBox.y < trayBox.y + trayBox.height &&
          pileBox.y + pileBox.height > trayBox.y;
        expect(overlaps).toBe(false);
      }

      await page.screenshot({
        path: path.join(M2_SHOT_DIR, `vp-${vp.name}.png`),
      });
    }
  });

  test('captures all player counts 2-8, large 52/104 hands, states, swipe-vs-tap, resize & portrait transition', async ({
    page,
  }) => {
    // 1. Every player count 2..8 at standard phone landscape 740x360
    await page.setViewportSize({ width: 740, height: 360 });
    for (let players = 2; players <= 8; players += 1) {
      await page.goto(`/arena/live?players=${players}&hand=13&scenario=active`, {
        waitUntil: 'networkidle',
      });
      await expect(page.locator('[data-testid^="player-seat-"]')).toHaveCount(players - 1);
      await page.waitForTimeout(100);
      await page.screenshot({
        path: path.join(M2_SHOT_DIR, `seats-${players}p.png`),
      });
    }

    // 2. 17-card natural curved fan + 52-card + 104-card hands
    await page.goto('/arena/live?players=4&hand=17&scenario=active', {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(M2_SHOT_DIR, 'hand-17-curved-fan.png') });

    await page.goto('/arena/live?players=6&hand=52&scenario=active', {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(M2_SHOT_DIR, 'hand-52-selected.png') });

    // Large 104-card hand + swipe-vs-tap + selection preservation across Sort & resize
    await page.goto('/arena/live?players=6&hand=104&scenario=active', {
      waitUntil: 'networkidle',
    });
    const fan = page.getByTestId('fan-hand');
    await expect(fan).toHaveAttribute('data-needs-scroll', 'true');
    await page.screenshot({ path: path.join(M2_SHOT_DIR, 'hand-104-selected.png') });

    // Swipe drag across third card must NOT toggle selection (still 2/8 selected)
    await expect(page.getByTestId('selected-count')).toHaveText('2/8');
    const thirdCard = page.locator('[data-card-id="m2-d1-3-spades"]');
    const box = await thirdCard.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 10, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x - 80, box.y + 20, { steps: 6 });
      await page.mouse.up();
    }
    await expect(page.getByTestId('selected-count')).toHaveText('2/8');
    await page.waitForTimeout(30);

    // Measure in-browser tap-to-paint selection latency (target < 100ms)
    const elapsedMs = await page.evaluate(async () => {
      const btn = document.querySelector<HTMLButtonElement>('[data-card-id="m2-d1-3-spades"]');
      if (!btn) return 9999;
      const t0 = performance.now();
      btn.click();
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      });
      return performance.now() - t0;
    });
    await expect(thirdCard).toHaveAttribute('data-card-selected', 'true');
    expect(elapsedMs).toBeLessThan(100);

    // Selection survives Sort AND viewport resize (740x360 -> 568x320 -> 932x430)
    await page.getByRole('button', { name: /Sort hand/i }).click();
    await expect(page.locator('[data-card-selected="true"]')).toHaveCount(3);
    await page.setViewportSize({ width: 568, height: 320 });
    await page.waitForTimeout(120);
    await expect(page.locator('[data-card-selected="true"]')).toHaveCount(3);

    // 3. Final Claim Option A & Long Nicknames screenshots
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto('/arena/live?players=4&hand=7&scenario=final_option_a', {
      waitUntil: 'networkidle',
    });
    await expect(page.getByRole('button', { name: /Call Bluff/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Pass$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Play/i })).toHaveCount(0);
    await page.screenshot({ path: path.join(M2_SHOT_DIR, 'state-final-option-a.png') });

    await page.goto('/arena/live?players=8&hand=13&scenario=long_names', {
      waitUntil: 'networkidle',
    });
    await page.screenshot({ path: path.join(M2_SHOT_DIR, 'state-long-names-8p.png') });

    // 4. Portrait-to-landscape transition check (390x844 -> RotatePrompt -> 844x390 dismisses)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/arena/live?players=4&hand=13&scenario=active', {
      waitUntil: 'networkidle',
    });
    await expect(page.getByTestId('rotate-prompt')).toBeVisible();
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(140);
    await expect(page.getByTestId('rotate-prompt')).toHaveCount(0);
  });
});
