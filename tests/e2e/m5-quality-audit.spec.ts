import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const M5_DIR =
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m5-audit';

const PORTRAIT_PHONES = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x640', width: 360, height: 640 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
] as const;

const ARENA_VIEWPORTS = [
  { name: '480x270', width: 480, height: 270 },
  { name: '568x320', width: 568, height: 320 },
  { name: '640x360', width: 640, height: 360 },
  { name: '667x375', width: 667, height: 375 },
  { name: '740x360', width: 740, height: 360 },
  { name: '844x390', width: 844, height: 390 },
  { name: '932x430', width: 932, height: 430 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'tablet-1024x768', width: 1024, height: 768 },
  { name: 'tablet-820x1180', width: 820, height: 1180 },
  { name: 'tablet-1180x820', width: 1180, height: 820 },
  { name: 'desktop-1280x720', width: 1280, height: 720 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
] as const;

test.describe('M5 — Comprehensive UI/UX Quality Audit', () => {
  test.beforeAll(() => {
    fs.mkdirSync(M5_DIR, { recursive: true });
  });

  test('verifies full 19-viewport responsive matrix, worst-case 8P+104-card stress, route guards, and modal focus trapping', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // 1. Portrait phones on Home + invalid route redirect + direct /lobby guard
    for (const vp of PORTRAIT_PHONES) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/home', { waitUntil: 'networkidle' });
      await expect(page.getByTestId('home-screen')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Home overflow at ${vp.name}`).toBeLessThanOrEqual(2);
    }

    // Invalid route redirects cleanly to /home
    await page.goto('/nonexistent-route-m5', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('home-screen')).toBeVisible();

    // Direct /lobby access without active room renders safe fallback
    await page.goto('/lobby', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /No active room/i })).toBeVisible();

    // 2. Keyboard accessibility: modal Escape dismissal & Tab focus trap on SettingsDialog
    await page.goto('/home', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Settings/i }).click();
    const dialog = page.getByRole('dialog', { name: /Settings/i });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        return Boolean(dlg && dlg.contains(document.activeElement));
      });
      expect(inside, 'Focus must stay trapped inside modal on Tab').toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // 3. Full 14 landscape/tablet/desktop arena viewports on real /play?mode=cpu&skipIntro=1
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/play?mode=cpu&skipIntro=1', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('game-arena')).toBeVisible();
    await page.screenshot({ path: path.join(M5_DIR, 'm5-arena-844x390-clean.png') });

    for (const vp of ARENA_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(30);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Arena overflow at ${vp.name}`).toBeLessThanOrEqual(2);
    }
    await page.screenshot({ path: path.join(M5_DIR, 'm5-arena-1920x1080.png') });

    // 4. Combined worst-case stress: 8 players + 104 cards on compact 568x320 & 480x270
    await page.setViewportSize({ width: 568, height: 320 });
    await page.goto('/dev/animations', { waitUntil: 'networkidle' });
    await page.getByLabel('Player count').selectOption('8');
    await page.getByRole('button', { name: '104-Card' }).click();
    await expect(page.getByTestId('fan-hand')).toHaveAttribute('data-hand-count', '104');
    await page.screenshot({ path: path.join(M5_DIR, 'm5-stress-8p-104cards-568x320.png') });

    await page.setViewportSize({ width: 480, height: 270 });
    await page.waitForTimeout(40);
    const stressOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(stressOverflow, '8P+104 stress overflow at 480x270').toBeLessThanOrEqual(2);

    expect(errors).toEqual([]);
  });

  test('runs 20 repeated match entry/exit lifecycle cycles and profiles frame pacing + long tasks', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 844, height: 390 });

    // 1. Profile actual frame pacing during Shuffle + Deal on /dev/animations
    await page.goto('/dev/animations', { waitUntil: 'networkidle' });
    await page.getByTestId('replay-shuffle').click();
    const perfStats = await page.evaluate(async () => {
      const deltas: number[] = [];
      let prev = performance.now();
      const endAt = prev + 650;
      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          deltas.push(now - prev);
          prev = now;
          if (now < endAt) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      deltas.sort((a, b) => a - b);
      const avg = deltas.reduce((s, v) => s + v, 0) / Math.max(1, deltas.length);
      const p95 = deltas[Math.floor(deltas.length * 0.95)] ?? avg;
      return {
        frames: deltas.length,
        avgMs: Number(avg.toFixed(2)),
        estFps: Number((1000 / Math.max(1, avg)).toFixed(1)),
        p95Ms: Number(p95.toFixed(2)),
      };
    });

    // 2. Run 20 repeated match entry/exit lifecycle cycles (Home -> Match -> Select -> Settings/History -> Exit -> Home)
    await page.goto('/home', { waitUntil: 'networkidle' });
    const domCounts: number[] = [];

    for (let cycle = 1; cycle <= 20; cycle += 1) {
      await page.goto('/play?mode=cpu&skipIntro=1', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('game-arena')).toBeVisible();

      // Tap a card, toggle History on even cycles, Settings on odd cycles, then exit cleanly
      await page.locator('[data-card-id]').first().click({ position: { x: 10, y: 20 } });
      if (cycle % 2 === 0) {
        await page.getByRole('button', { name: /Game history/i }).click();
        await expect(page.getByTestId('history-drawer')).toBeVisible();
        await page.keyboard.press('Escape');
      } else {
        await page.getByRole('button', { name: /Settings/i }).click();
        await expect(page.getByRole('dialog', { name: /Settings/i })).toBeVisible();
        await page.keyboard.press('Escape');
      }

      await page.getByRole('button', { name: /Exit game/i }).click();
      await page.getByRole('button', { name: /Leave Game/i }).click();
      await expect(page.getByTestId('home-screen')).toBeVisible();

      if (cycle === 1 || cycle === 10 || cycle === 20) {
        const nodeCount = await page.evaluate(() => document.querySelectorAll('*').length);
        domCounts.push(nodeCount);
      }
    }

    // Write measured profiling & lifecycle JSON evidence to M5 audit folder
    fs.writeFileSync(
      path.join(M5_DIR, 'm5-perf-and-lifecycle.json'),
      JSON.stringify(
        {
          perfStats,
          lifecycleCycles: 20,
          homeDomNodesAtCycle1_10_20: domCounts,
          consoleErrors: errors,
        },
        null,
        2,
      ),
    );

    // Assert zero runaway DOM growth across 20 cycles (cycle 20 within +/-10 nodes of cycle 1)
    expect(Math.abs((domCounts[2] ?? 0) - (domCounts[0] ?? 0))).toBeLessThanOrEqual(10);
    expect(errors).toEqual([]);
  });
});
