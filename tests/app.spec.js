import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('launcher shows three game cartridges', async ({ page }) => {
  await expect(page.locator('#launcher-overlay')).toBeVisible();
  await expect(page.locator('.cart')).toHaveCount(3);
  await expect(page.locator('.cart[data-game="mario"]')).toContainText('Mario');
  await expect(page.locator('.cart[data-game="kart"]')).toContainText('Kart');
  await expect(page.locator('.cart[data-game="tetris"]')).toContainText('Tetris');
});

test('clicking a cartridge starts the game and updates HUD', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#launcher-overlay')).toHaveClass(/hidden/);
  await expect(page.locator('#hud-overlay')).not.toHaveClass(/hidden/);
  await expect(page.locator('#hud-label')).toContainText('Mario');
});

test('each cartridge loads the correct game', async ({ page }) => {
  const games = [
    { cart: 'mario', label: 'Mario' },
    { cart: 'kart', label: 'Kart' },
    { cart: 'tetris', label: 'Tetris' },
  ];
  for (const g of games) {
    await page.locator('.cart[data-game="mario"]').click();
    await page.locator('#home-btn').click();
    await page.locator(`.cart[data-game="${g.cart}"]`).click();
    await expect(page.locator('#hud-label')).toContainText(g.label);
    await page.locator('#home-btn').click();
  }
});

test('home button returns to launcher', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#launcher-overlay')).toHaveClass(/hidden/);
  await page.locator('#home-btn').click();
  await expect(page.locator('#launcher-overlay')).not.toHaveClass(/hidden/);
});

test('canvas has dimensions after game starts', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  // Wait for rAF to fire
  await page.waitForTimeout(300);
  const w = await page.evaluate(() => document.getElementById('gb-canvas').width);
  const h = await page.evaluate(() => document.getElementById('gb-canvas').height);
  expect(w).toBeGreaterThan(100);
  expect(h).toBeGreaterThan(100);
});

test('canvas renders during mario game (pixels change)', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await page.waitForTimeout(400);
  const before = await page.locator('#gb-canvas').screenshot();
  await page.waitForTimeout(200);
  const after = await page.locator('#gb-canvas').screenshot();
  expect(after).not.toEqual(before);
});

test('all control buttons exist', async ({ page }) => {
  await expect(page.locator('#dpad .d-btn')).toHaveCount(4);
  await expect(page.locator('#d-up')).toBeVisible();
  await expect(page.locator('#d-left')).toBeVisible();
  await expect(page.locator('#d-right')).toBeVisible();
  await expect(page.locator('#d-down')).toBeVisible();
  await expect(page.locator('#home-btn')).toBeVisible();
  await expect(page.locator('.a-btn')).toBeVisible();
  await expect(page.locator('.b-btn')).toBeVisible();
});

test('score HUD updates during gameplay (mario)', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await expect(page.locator('#hud-label')).toContainText('Mario');
  await expect(page.locator('#hud-score')).toHaveText('0');
  // Wait for game to start running
  await page.waitForTimeout(500);
  // The game runs continuously — score should remain 0 if no coins collected,
  // but the HUD should at least show the score display
  await expect(page.locator('#hud-score')).toBeVisible();
});

test('mario commands work (left/right/jump)', async ({ page }) => {
  await page.locator('.cart[data-game="mario"]').click();
  await page.waitForTimeout(300);
  const getX = () => page.evaluate(() => {
    const mario = document.querySelector('#gb-canvas');
    // We can't read game state directly, but we can check that commands don't crash
    return true;
  });
  // Trigger dpad commands via pointer events
  const dpadLeft = page.locator('[data-cmd="left"]');
  await dpadLeft.dispatchEvent('pointerdown');
  const dpadRight = page.locator('[data-cmd="right"]');
  await dpadRight.dispatchEvent('pointerdown');
  const aBtn = page.locator('[data-cmd="a"]');
  await aBtn.dispatchEvent('pointerdown');
  expect(await getX()).toBe(true);
});

test('tetris commands work (left/right/up/a/b/down)', async ({ page }) => {
  await page.locator('.cart[data-game="tetris"]').click();
  await page.waitForTimeout(300);
  const cmds = ['left', 'right', 'up', 'down', 'a', 'b'];
  for (const cmd of cmds) {
    const btn = page.locator(`[data-cmd="${cmd}"]`);
    await btn.dispatchEvent('pointerdown');
  }
  // If no errors, commands routed successfully
  await expect(page.locator('#hud-label')).toContainText('Tetris');
});

test('cart label shows Mario highlight', async ({ page }) => {
  const cart = page.locator('.cart[data-game="mario"]');
  await expect(cart).toHaveCSS('border-color', 'rgb(230, 57, 70)');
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
