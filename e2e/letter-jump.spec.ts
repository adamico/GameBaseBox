import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

// Browser-mode C64 Library: five games, sorted by name (see src/data/mockGames.ts).
// "Unknown Game" sorts last, so a small window leaves it below the fold.
const LIBRARY_SIZE = 5;

async function openLibrary(page: Page, settings: Record<string, unknown> = {}) {
  await page.setViewportSize({ width: 700, height: 500 });
  await seedImportedAtari800Settings(page);
  await page.addInitScript((extra) => {
    const current = JSON.parse(window.localStorage.getItem('gb64_settings') ?? '{}');
    window.localStorage.setItem('gb64_settings', JSON.stringify({ ...current, ...extra }));
  }, settings);
  await page.goto('/');
  await waitForAppReady(page);
}

const letterJump = (page: Page) => page.getByRole('navigation', { name: 'Letter jump' });
const resultCount = (page: Page) => page.getByTestId('filter-bar').getByTestId('result-count');
const libraryTitle = (page: Page, name: string) =>
  page.locator('[data-library-index]').filter({ hasText: name }).first();

for (const themeId of ['arcade-void', 'cyberpunk-crt', 'c64-edition'] as const) {
  test(`in ${themeId}, a Letter jump scrolls to the first matching game without changing the Result count`, async ({ page }) => {
    await openLibrary(page, { themeId });
    await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
    await expect(libraryTitle(page, 'Unknown Game')).not.toBeInViewport();

    await letterJump(page).getByRole('button', { name: 'U', exact: true }).click();

    await expect(libraryTitle(page, 'Unknown Game')).toBeInViewport();
    await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
    // Games under other letters stay in the Library.
    await expect(page.locator('[data-library-index]')).toHaveCount(LIBRARY_SIZE);
    await expect(libraryTitle(page, 'Archon')).toBeAttached();
  });
}

test('a Letter jump keeps the search text and its Filter tag', async ({ page }) => {
  await openLibrary(page);
  const search = page.getByPlaceholder('QUICK SEARCH');
  await search.fill('archon');
  const tag = page.getByTestId('search-filter-tag');
  await expect(tag).toBeVisible();
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE} games`);

  await letterJump(page).getByRole('button', { name: 'A', exact: true }).click();

  await expect(search).toHaveValue('archon');
  await expect(tag).toBeVisible();
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE} games`);
});

test('a Letter jump is not a Filter, so Clear does not appear for it', async ({ page }) => {
  await openLibrary(page);
  await letterJump(page).getByRole('button', { name: 'C', exact: true }).click();

  await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
  await expect(page.getByTestId('filter-bar').getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0);
});

// At a narrow window the Library header wraps onto several rows, so it is
// taller than at full width. The rail must still start below it, with '#'
// and A visible and clickable rather than hidden behind the header.
for (const themeId of ['arcade-void', 'cyberpunk-crt', 'c64-edition'] as const) {
  test(`in ${themeId}, a narrow window shows the whole Letter jump rail below the header`, async ({ page }) => {
    await openLibrary(page, { themeId });
    await page.setViewportSize({ width: 380, height: 1000 });

    const header = page.getByTestId('library-header');
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();

    for (const letter of ['#', 'A', 'Z']) {
      const button = letterJump(page).getByRole('button', { name: letter, exact: true });
      // The rail scrolls on its own when it is taller than the window; the
      // top of it never needs scrolling.
      if (letter === 'Z') await button.scrollIntoViewIfNeeded();
      await expect(button).toBeInViewport();
      const box = await button.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);
    }

    // Clicking fails if the header still covers the button.
    await letterJump(page).getByRole('button', { name: 'A', exact: true }).click({ timeout: 2000 });
    await expect(letterJump(page).getByRole('button', { name: 'A', exact: true })).toHaveAttribute('aria-current', 'location');
    await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
  });
}
