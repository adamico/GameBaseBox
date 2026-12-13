import { test, expect, type Page } from '@playwright/test';
import { useTheme as startInTheme } from './contrast-harness';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

// C64 Edition Library tiles and search box follow the Focus rules (ADR 0001):
// every action stays reachable by mouse whether or not a tile has Focus, and
// decorative cursors only show on the element that has Focus.

const cards = (page: Page) => page.getByTestId('c64-rom-card');
const focusedCard = (page: Page) => cards(page).and(page.locator('[data-focused="true"]'));

async function openC64Library(page: Page) {
  await seedImportedAtari800Settings(page);
  await startInTheme(page, 'c64-edition');
  await page.goto('/');
  await waitForAppReady(page);
  await expect(cards(page).first()).toBeVisible();
}

/** Moves Focus with the arrow keys until the named game's tile has it. */
async function focusGame(page: Page, name: string) {
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('ArrowRight');
    const title = await focusedCard(page).getByTestId('c64-focused-title').textContent().catch(() => null);
    if (title === name) return focusedCard(page);
  }
  throw new Error(`Could not move Focus to ${name}`);
}

test('no C64 Edition tile looks focused before any key input', async ({ page }) => {
  await openC64Library(page);
  await expect(focusedCard(page)).toHaveCount(0);

  await page.keyboard.press('ArrowRight');
  await expect(focusedCard(page)).toHaveCount(1);
});

test('no Cyberpunk CRT card looks focused before any key input', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await startInTheme(page, 'cyberpunk-crt');
  await page.goto('/');
  await waitForAppReady(page);
  const crtCards = page.getByTestId('cyberpunk-library-card');
  await expect(crtCards.first()).toBeVisible();
  await expect(crtCards.and(page.locator('[data-focused="true"]'))).toHaveCount(0);
});

test('hovering an idle C64 Edition tile keeps its favourite heart clickable', async ({ page }) => {
  await openC64Library(page);
  const card = cards(page).filter({ hasText: 'Boulder Dash' });
  await card.hover();

  const heart = card.getByRole('button', { name: 'Toggle favorite for Boulder Dash' });
  await expect(heart).toHaveAttribute('aria-pressed', 'false');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'false');
});

test('the focused C64 Edition tile keeps its favourite heart clickable under the pointer', async ({ page }) => {
  await openC64Library(page);
  const card = await focusGame(page, 'Boulder Dash');
  await card.hover();

  const heart = card.getByRole('button', { name: 'Toggle favorite for Boulder Dash' });
  await expect(heart).toBeVisible();
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
});

test('the focused C64 Edition tile title is not truncated at the default grid width', async ({ page }) => {
  await openC64Library(page);
  const card = await focusGame(page, 'Boulder Dash');
  const title = card.getByTestId('c64-focused-title');

  const overflow = await title.evaluate((element) => ({
    across: element.scrollWidth - element.clientWidth,
    down: element.scrollHeight - element.clientHeight,
  }));
  expect(overflow).toEqual({ across: 0, down: 0 });
});

test('the C64 Edition tile cursor only blinks on the focused tile', async ({ page }) => {
  await openC64Library(page);
  await expect(page.getByTestId('c64-blinking-cursor')).toHaveCount(0);

  await page.keyboard.press('ArrowRight');
  await expect(focusedCard(page).getByTestId('c64-blinking-cursor')).toBeVisible();
  await expect(page.getByTestId('c64-blinking-cursor')).toHaveCount(1);
});

test('the C64 Edition search box shows no blinking cursor until it gets focus', async ({ page }) => {
  await openC64Library(page);
  const search = page.getByTestId('library-header').getByRole('textbox');
  const cursor = page.getByTestId('c64-search-cursor');

  await expect(cursor).toBeHidden();
  await search.focus();
  await expect(cursor).toBeVisible();
  await search.blur();
  await expect(cursor).toBeHidden();
});
