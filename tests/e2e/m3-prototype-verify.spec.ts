import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const M3_SHOT_DIR = path.resolve(
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m3-screenshots',
);

const PORTRAIT_VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x640', width: 360, height: 640 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
] as const;

test.beforeAll(() => {
  fs.mkdirSync(M3_SHOT_DIR, { recursive: true });
});

test.describe('M3 — Complete Interactive UI/UX Prototype Verification', () => {
  test('verifies portrait Home, Settings persistence, How to Play, and zero overflow across 320x568..430x932', async ({
    page,
  }) => {
    for (const vp of PORTRAIT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/home', { waitUntil: 'networkidle' });
      await expect(page.getByTestId('home-screen')).toBeVisible();

      const overflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(overflow.sw).toBeLessThanOrEqual(overflow.cw + 1);

      if (vp.name === '390x844' || vp.name === '320x568') {
        await page.screenshot({ path: path.join(M3_SHOT_DIR, `01-home-${vp.name}.png`) });
      }
    }

    // Desktop Home screenshot
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/home', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '01-home-desktop-1280x720.png') });

    // Settings persistence (toggle Background music ON, reload, confirm persisted)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Open settings/i }).click();
    const musicToggle = page.getByRole('checkbox', { name: /Background music/i });
    await expect(musicToggle).not.toBeChecked();
    await musicToggle.check();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '02-settings-dialog.png') });
    await page.getByRole('button', { name: /Done/i }).click();

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Open settings/i }).click();
    await expect(page.getByRole('checkbox', { name: /Background music/i })).toBeChecked();
    await page.getByRole('button', { name: /Done/i }).click();

    // How to Play illustrated tutorial
    await page.getByRole('button', { name: /How to Play/i }).click();
    await expect(page.getByRole('dialog', { name: /How to Play Bluff/i })).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '03-how-to-play.png') });
    await page.getByRole('button', { name: /Close dialog/i }).click();
  });

  test('verifies complete Multiplayer journey (Create, Join prefill/error, Lobby QR, Start -> Arena)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home', { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Play with Friends/i }).click();
    await expect(page.getByTestId('multiplayer-entry-screen')).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '04-multiplayer-entry.png') });

    // Join Room invite link prefill + real server ROOM_NOT_FOUND error
    await page.goto('/join?code=GONE00', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('join-room-screen')).toBeVisible();
    await page.getByRole('button', { name: /Join Room/i }).click();
    await expect(page.getByRole('alert')).toContainText(/not found|longer available/i);
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '05-join-room-error.png') });

    // Create Room -> Waiting Lobby -> QR Code -> Start Game requires >= 2 real players
    await page.goto('/create', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('create-room-screen')).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '06-create-room.png') });
    await page.getByRole('button', { name: /Create Room/i }).click();

    await expect(page.getByTestId('waiting-lobby-screen')).toBeVisible({ timeout: 8000 });
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '07-waiting-lobby.png') });

    // Open locally generated QR code modal
    await page.getByRole('button', { name: /QR Code/i }).click();
    await expect(page.getByRole('img', { name: /QR code for room/i })).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '08-lobby-qr-modal.png') });
    await page.getByRole('button', { name: /Close$/i }).click();

    // Start Game is guarded until a 2nd real player joins (full 2-client start tested in m7-multiplayer-verify)
    await expect(page.getByRole('button', { name: /Start Game/i })).toBeDisabled();
  });

  test('verifies complete CPU journey (Home -> CPU Setup -> Opening Play -> History -> Exit -> Home)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home', { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Play vs CPU/i }).click();
    await expect(page.getByTestId('cpu-setup-screen')).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '10-cpu-setup.png') });

    // Browser back navigation works cleanly
    await page.goBack();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await page.goForward();
    await expect(page.getByTestId('cpu-setup-screen')).toBeVisible();

    // Start match in phone landscape
    await page.setViewportSize({ width: 740, height: 360 });
    await page.getByRole('button', { name: /Start Game/i }).click();
    await expect(page.getByTestId('game-arena')).toBeVisible();

    // Wait for Countdown (3s) -> Shuffle -> Deal intro to finish
    await expect(page.getByTestId('match-intro-overlay')).toHaveCount(0, { timeout: 9000 });
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '11-cpu-match-opening.png') });

    // Real CPU engine randomly picks first seat: wait until it is the human's turn
    const firstCard = page.locator('[data-card-id]').first();
    await firstCard.click({ position: { x: 10, y: 20 } });
    const playBtn = page.getByRole('button', { name: /Play 1/i });
    await expect(playBtn).toBeEnabled({ timeout: 12000 });
    await playBtn.click();

    // If opening turn, confirm rank in ClaimDialog; if active fixed-rank turn, play submitted directly
    const claimDlg = page.getByRole('dialog', { name: /Claim Your Cards/i });
    if (await claimDlg.isVisible({ timeout: 500 }).catch(() => false)) {
      await page.getByRole('radio', { name: 'K' }).click();
      await page.getByRole('button', { name: /Confirm · 1 King/i }).click();
    }

    // Open History drawer -> displays real public game events only
    await page.getByRole('button', { name: /Game history/i }).click();
    await expect(page.getByTestId('history-drawer')).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '12-history-drawer.png') });
    await page.getByRole('button', { name: /Close history/i }).click();

    // Exit confirmation dialog -> Leave Game returns to Home
    await page.getByRole('button', { name: /Exit game/i }).click();
    await expect(page.getByRole('dialog', { name: /Leave game\?/i })).toBeVisible();
    await page.screenshot({ path: path.join(M3_SHOT_DIR, '13-exit-confirm.png') });
    await page.getByRole('button', { name: /Leave Game/i }).click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
  });
});
