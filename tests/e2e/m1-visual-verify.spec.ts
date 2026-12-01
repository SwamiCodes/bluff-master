import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(
  'C:/Users/zp2d/.gemini/antigravity/brain/7f7d1036-833c-416c-a209-da1d25be79b0/m1-screenshots',
);

const MOBILE_VIEWPORTS = [
  { name: '480x270', width: 480, height: 270 },
  { name: '568x320', width: 568, height: 320 },
  { name: '640x360', width: 640, height: 360 },
  { name: '667x375', width: 667, height: 375 },
  { name: '740x360', width: 740, height: 360 },
  { name: '844x390', width: 844, height: 390 },
  { name: '932x430', width: 932, height: 430 },
] as const;

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('M1 Visual Verification & Screenshot Capture', () => {
  test('captures typography studies, 6 representative cards, states, and 13/26/52/104 fan racks', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto('/cards', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Card Design Workbench/i })).toBeVisible();

    // 1. Typography Options A, B, and C
    const typoSection = page.locator('#typography-studies');
    await typoSection.scrollIntoViewIfNeeded();
    await typoSection.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-typography-options-abc.png'),
    });

    // 2. Representative 6-card gallery + individual close-ups
    const gallerySection = page.locator('#representative-artwork');
    await gallerySection.scrollIntoViewIfNeeded();
    await gallerySection.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-representative-cards-6.png'),
    });

    const gallery = page.getByTestId('representative-gallery');
    const cardLabels = [
      { testFile: '02a-ace-of-spades.png', selector: '[data-card-face="A-spades"]' },
      { testFile: '02b-ten-of-hearts.png', selector: '[data-card-face="10-hearts"]' },
      { testFile: '02c-king-of-clubs.png', selector: '[data-card-face="K-clubs"]' },
      { testFile: '02d-queen-of-hearts.png', selector: '[data-card-face="Q-hearts"]' },
      { testFile: '02e-jack-of-diamonds.png', selector: '[data-card-face="J-diamonds"]' },
      { testFile: '02f-card-back.png', selector: '[data-card-back="free-arena-v1"]' },
    ];

    for (const item of cardLabels) {
      const el = gallery.locator(item.selector).first();
      await expect(el).toBeVisible();
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        // Verify strict 5:7 aspect ratio (1.4 ± 0.03)
        expect(box.height / box.width).toBeGreaterThan(1.37);
        expect(box.height / box.width).toBeLessThan(1.43);
      }
      await el.screenshot({ path: path.join(SCREENSHOT_DIR, item.testFile) });
    }

    // 3. Normal, Hovered, Selected, Disabled, Face-down, Revealed, Flip states + mobile scale
    const statesSection = page.locator('#card-states');
    await statesSection.scrollIntoViewIfNeeded();
    await statesSection.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-card-states-and-mobile-scale.png'),
    });

    // 4. Curved fan rack with 13, 26, 52, and 104 cards
    const fanSection = page.locator('#curved-fan-preview');
    await fanSection.scrollIntoViewIfNeeded();
    const previewFrame = page.getByTestId('viewport-preview-frame');

    for (const handSize of ['13', '26', '52', '104'] as const) {
      await fanSection.getByRole('radio', { name: handSize, exact: true }).click();
      await page.waitForTimeout(180);
      await previewFrame.screenshot({
        path: path.join(SCREENSHOT_DIR, `04-fan-${handSize}-cards.png`),
      });
    }

    // Verify 104-card scroll + selection preservation across Sort
    const rack = page.getByTestId('m1-fan-rack');
    await expect(rack).toHaveAttribute('data-needs-scroll', 'true');
    const scrollInfo = await rack.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollInfo.scrollWidth).toBeGreaterThan(scrollInfo.clientWidth);

    // Selected count before and after Sort must be preserved
    await expect(fanSection.getByText(/2 \/ 8 selected/i)).toBeVisible();
    await fanSection.getByRole('button', { name: /^Sort$/i }).click();
    await expect(fanSection.getByText(/2 \/ 8 selected/i)).toBeVisible();

    // 5. All 12 distinct suit-specific royal courts
    const courtsSection = page.locator('#royal-courts-12');
    await courtsSection.scrollIntoViewIfNeeded();
    await expect(courtsSection.locator('[data-court-variant]')).toHaveCount(12);
    await courtsSection.screenshot({
      path: path.join(SCREENSHOT_DIR, '06-all-12-royal-courts.png'),
    });

    // 6. Complete 52-card deck gallery + universal card back
    const fullDeckSection = page.locator('#full-deck-52');
    await fullDeckSection.scrollIntoViewIfNeeded();
    await expect(fullDeckSection.locator('[data-card-face]')).toHaveCount(52);
    await expect(fullDeckSection.locator('[data-card-back="free-arena-v1"]')).toHaveCount(1);
    await fullDeckSection.screenshot({
      path: path.join(SCREENSHOT_DIR, '07-complete-52-card-gallery.png'),
    });
  });

  test('verifies actual browser mobile landscape viewports (480x270 .. 932x430), swipe vs tap, and no clipping', async ({
    page,
  }) => {
    for (const vp of MOBILE_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/cards/mobile-preview?hand=13&study=optionA', {
        waitUntil: 'networkidle',
      });
      await expect(page.getByTestId('arena-shell')).toBeVisible();
      await page.waitForTimeout(160);

      // Assert no document scrollbars in actual mobile landscape viewport
      const overflow = await page.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollHeight).toBeLessThanOrEqual(overflow.clientHeight + 1);
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

      // Assert selected lifted card is NOT clipped above top or below bottom of viewport
      const selectedCard = page.locator('[data-card-selected="true"]').first();
      await expect(selectedCard).toBeVisible();
      const selBox = await selectedCard.boundingBox();
      expect(selBox).not.toBeNull();
      if (selBox) {
        expect(selBox.y).toBeGreaterThanOrEqual(0);
        expect(selBox.y + selBox.height).toBeLessThanOrEqual(vp.height + 2);
      }

      // Capture actual full-viewport browser screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `05-mobile-${vp.name}.png`),
      });
    }

    // Verify swipe-vs-tap discrimination on 52-card scrollable hand at 740x360
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto('/cards/mobile-preview?hand=52&study=optionA', {
      waitUntil: 'networkidle',
    });
    const rack = page.getByTestId('m1-fan-rack');
    await expect(rack).toHaveAttribute('data-needs-scroll', 'true');

    // Initial selection is 2/4
    await expect(page.getByText('2/4 selected')).toBeVisible();

    // Perform a horizontal drag swipe (> 60px) across a card in the rack
    const firstCard = page.locator('[data-card-id="rep-as"]');
    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 - 90, box.y + box.height / 2, { steps: 6 });
      await page.mouse.up();
    }
    // Swipe must NOT accidentally select rep-as!
    await expect(page.getByText('2/4 selected')).toBeVisible();

    // Now perform a clean tap on the visible left index strip of rep-as -> must select it (3/4)
    await firstCard.click({ position: { x: 10, y: 20 } });
    await expect(page.getByText('3/4 selected')).toBeVisible();
  });
});
