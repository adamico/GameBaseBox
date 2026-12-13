import { test, expect, type Locator, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

// ADR 0001: Hover is purely visual and never moves Focus. The wheel scrolls the
// panel under the pointer.

const focusedGame = (page: Page) => page.locator('[data-library-game-button][aria-current="true"]');

async function moveAway(page: Page) {
  await page.mouse.move(2, 2);
}

test('hovering a Library tile leaves Focus where the keyboard put it', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
  const games = page.locator('[data-library-game-button]');
  await expect(games.nth(3)).toBeVisible();

  await games.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(focusedGame(page)).toHaveCount(1);
  const focusedTitle = await focusedGame(page).innerText();

  await games.nth(3).hover();
  await page.mouse.move(10, 10);
  await games.nth(3).hover();

  await expect(focusedGame(page)).toHaveText(focusedTitle);
});

test('hovering a Library list row leaves Focus where the keyboard put it', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByRole('button', { name: /^List/ }).click();
  const games = page.locator('[data-library-game-button]');
  await expect(games.nth(3)).toBeVisible();

  await games.first().focus();
  await page.keyboard.press('ArrowDown');
  const focusedTitle = await focusedGame(page).innerText();

  await games.nth(3).hover();
  await expect(focusedGame(page)).toHaveText(focusedTitle);
});

async function tileSize(tile: Locator) {
  const box = await tile.boundingBox();
  expect(box).not.toBeNull();
  return Math.round(box!.width);
}

test('a Library tile hover effect ends when the pointer leaves', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
  const tile = page.locator('[data-library-game-button]').nth(2).locator('xpath=ancestor::div[contains(@class,"cursor-pointer")][1]');
  await expect(tile).toBeVisible();
  await moveAway(page);
  const restingWidth = await tileSize(tile);

  await tile.hover();
  await expect.poll(() => tileSize(tile)).toBeGreaterThan(restingWidth);

  await moveAway(page);
  await expect.poll(() => tileSize(tile)).toBe(restingWidth);
});

for (const theme of ['default', 'c64-edition', 'arcade-void', 'cyberpunk-crt'] as const) {
  test(`${theme}: a key press shows a visible focus ring in the Library`, async ({ page }) => {
    await page.addInitScript((themeId) => {
      window.localStorage.setItem('gb64_settings', JSON.stringify(themeId === 'default' ? {} : { themeId }));
    }, theme);
    await page.goto('/');
    await waitForAppReady(page);
    const focused = page.locator('[data-library-game-button][aria-current="true"], [data-focused="true"]');

    await page.keyboard.press('ArrowRight');
    await expect(focused.first()).toBeVisible();

    // A ring is an outline or a box shadow on the focused control or its card.
    const ringed = await focused.first().evaluate((element) => {
      for (let node: Element | null = element, depth = 0; node && depth < 4; node = node.parentElement, depth += 1) {
        const style = getComputedStyle(node);
        if (style.boxShadow !== 'none') return true;
        if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) return true;
      }
      return false;
    });
    expect(ringed).toBe(true);
  });
}

test('the wheel scrolls the Library without moving Focus', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
  const games = page.locator('[data-library-game-button]');
  await expect(games.nth(3)).toBeVisible();
  await games.first().focus();
  await page.keyboard.press('ArrowRight');
  const focusedTitle = await focusedGame(page).innerText();

  const box = await games.nth(3).boundingBox();
  await page.mouse.move(box!.x + 5, box!.y + 5);
  for (let step = 0; step < 4; step += 1) {
    await page.mouse.wheel(0, 300);
  }

  await expect(focusedGame(page)).toHaveText(focusedTitle);
});
