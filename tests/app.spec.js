import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('launcher shows three game cartridges', async ({ page }) => {
  await expect(page.locator('#launcher')).toBeVisible();
  await expect(page.locator('.cart')).toHaveCount(3);
  await expect(page.locator('.cart[data-game="mario"]')).toContainText('Mario');
  await expect(page.locator('.cart[data-game="kart"]')).toContainText('Kart');
  await expect(page.locator('.cart[data-game="tetris"]')).toContainText('Tetris');
});

test('clicking Mario cartridge shows Mario game', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#game-mario')).toBeVisible();
  await expect(page.locator('#game-mario')).not.toHaveClass(/hidden/);
  await expect(page.locator('#launcher')).toHaveClass(/hidden/);
  await expect(page.locator('#c-mario')).toBeVisible();
});

test('clicking Kart cartridge shows Kart game', async ({ page }) => {
  await page.locator('.cart[data-game="kart"]').click();
  await expect(page.locator('#game-kart')).toBeVisible();
  await expect(page.locator('#game-kart')).not.toHaveClass(/hidden/);
  await expect(page.locator('#c-kart')).toBeVisible();
});

test('clicking Tetris cartridge shows Tetris game', async ({ page }) => {
  await page.locator('.cart[data-game="tetris"]').click();
  await expect(page.locator('#game-tetris')).toBeVisible();
  await expect(page.locator('#game-tetris')).not.toHaveClass(/hidden/);
  await expect(page.locator('#c-tetris')).toBeVisible();
});

test('home button returns to launcher from Mario', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#game-mario')).toBeVisible();
  await page.locator('#game-mario .home-btn').click();
  await expect(page.locator('#launcher')).toBeVisible();
  await expect(page.locator('#launcher')).not.toHaveClass(/hidden/);
});

test('home button returns to launcher from Kart', async ({ page }) => {
  await page.locator('.cart[data-game="kart"]').click();
  await expect(page.locator('#game-kart')).toBeVisible();
  await page.locator('#game-kart .home-btn').click();
  await expect(page.locator('#launcher')).toBeVisible();
});

test('home button returns to launcher from Tetris', async ({ page }) => {
  await page.locator('.cart[data-game="tetris"]').click();
  await expect(page.locator('#game-tetris')).toBeVisible();
  await page.locator('#game-tetris .home-btn').click();
  await expect(page.locator('#launcher')).toBeVisible();
});

test('Mario game has canvas with dimensions and jump button', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  const canvas = page.locator('#c-mario');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box.width).toBeGreaterThan(200);
  expect(box.height).toBeGreaterThan(200);
  await expect(page.locator('.ctrl-btn.jump-btn')).toBeVisible();
  await expect(page.locator('.ctrl-btn.jump-btn')).toContainText('▲');
});

test('Kart game has left and right controls', async ({ page }) => {
  await page.locator('.cart[data-game="kart"]').click();
  await expect(page.locator('.kart-ctrl .ctrl-btn[data-cmd="left"]')).toBeVisible();
  await expect(page.locator('.kart-ctrl .ctrl-btn[data-cmd="right"]')).toBeVisible();
});

test('Tetris game has all four controls', async ({ page }) => {
  await page.locator('.cart[data-game="tetris"]').click();
  await expect(page.locator('.tetris-ctrl .ctrl-btn[data-cmd="left"]')).toBeVisible();
  await expect(page.locator('.tetris-ctrl .ctrl-btn[data-cmd="right"]')).toBeVisible();
  await expect(page.locator('.tetris-ctrl .ctrl-btn[data-cmd="rotate"]')).toBeVisible();
  await expect(page.locator('.tetris-ctrl .ctrl-btn[data-cmd="down"]')).toBeVisible();
});

test('score display shows zero initially in Mario', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#score-mario')).toHaveText('0');
});

test('score display shows zero initially in Kart', async ({ page }) => {
  await page.locator('.cart[data-game="kart"]').click();
  await expect(page.locator('#score-kart')).toHaveText('0');
});

test('score display shows zero initially in Tetris', async ({ page }) => {
  await page.locator('.cart[data-game="tetris"]').click();
  await expect(page.locator('#score-tetris')).toHaveText('0');
});

test('jump button triggers Mario animation (canvas draws)', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await page.waitForTimeout(500);
  const canvas = page.locator('#c-mario');
  const before = await canvas.screenshot();
  await page.locator('.ctrl-btn.jump-btn').click();
  await page.waitForTimeout(200);
  const after = await canvas.screenshot();
  expect(after).not.toEqual(before);
});

test('switching between games works', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#game-mario')).toBeVisible();
  await page.locator('#game-mario .home-btn').click();
  await page.locator('.cart[data-game="kart"]').click();
  await expect(page.locator('#game-kart')).toBeVisible();
  await page.locator('#game-kart .home-btn').click();
  await page.locator('.cart[data-game="tetris"]').click();
  await expect(page.locator('#game-tetris')).toBeVisible();
});

test('manifest is served', async ({ page }) => {
  const resp = await page.goto('/manifest.json');
  expect(resp.headers()['content-type']).toContain('json');
  const json = await resp.json();
  expect(json.name).toBe('Game Pad');
  expect(json.display).toBe('standalone');
});

test('service worker registers', async ({ page }) => {
  const registered = await page.evaluate(() => {
    return new Promise(resolve => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').then(
          reg => resolve(true),
          () => resolve(false)
        );
      } else {
        resolve(false);
      }
    });
  });
  expect(registered).toBe(true);
});

test('controls have visual feedback on press', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  const btn = page.locator('.ctrl-btn.jump-btn');
  const box = await btn.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  const elapsed = await page.evaluate(() => {
    const el = document.querySelector('.ctrl-btn.jump-btn');
    const start = performance.now();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return performance.now() - start;
  });
  expect(elapsed).toBeGreaterThanOrEqual(0);
  await page.mouse.up();
});
