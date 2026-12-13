import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

// Browser-mode C64 Library: five games, one of them adult (see src/data/mockGames.ts).
const LIBRARY_SIZE = 5;

async function openLibrary(page: Page, settings: Record<string, unknown> = {}) {
  await seedImportedAtari800Settings(page);
  await page.addInitScript((extra) => {
    const current = JSON.parse(window.localStorage.getItem('gb64_settings') ?? '{}');
    window.localStorage.setItem('gb64_settings', JSON.stringify({ ...current, ...extra }));
  }, settings);
  await page.goto('/');
  await waitForAppReady(page);
}

const filterBar = (page: Page) => page.getByTestId('filter-bar');
const genreButton = (page: Page) => filterBar(page).getByRole('button', { name: /^Genre/ });
const subGenreButton = (page: Page) => filterBar(page).getByRole('button', { name: /^Sub-Genre/ });
const resultCount = (page: Page) => filterBar(page).getByTestId('result-count');

async function chooseGenre(page: Page, genre: string) {
  await genreButton(page).click();
  await page.getByRole('dialog', { name: 'Genre' }).getByRole('button', { name: genre, exact: true }).click();
}

test('choosing a genre shows it on the Genre Filter button and narrows the Result count', async ({ page }) => {
  await openLibrary(page);

  await chooseGenre(page, 'Strategy');

  await expect(genreButton(page)).toHaveText(/Genre:\s*Strategy/);
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE} games`);
});

test('the Sub-genre Filter button waits for a genre, and the genre ✕ clears both', async ({ page }) => {
  await openLibrary(page);
  await expect(subGenreButton(page)).toBeDisabled();
  // A disabled button takes no actions, so point at it once the Launch splash has gone.
  await expect(page.locator('.app-launch-splash')).toHaveCount(0, { timeout: 10_000 });
  const disabledBox = (await subGenreButton(page).boundingBox())!;
  await page.mouse.move(disabledBox.x + disabledBox.width / 2, disabledBox.y + disabledBox.height / 2);
  await expect(page.getByRole('tooltip')).toHaveText('Pick a genre first');

  await chooseGenre(page, 'Strategy');
  await expect(subGenreButton(page)).toBeEnabled();
  await subGenreButton(page).click();
  await page.getByRole('dialog', { name: 'Strategy sub-genres' }).getByRole('button', { name: 'Action Strategy' }).click();
  await expect(subGenreButton(page)).toHaveText(/Sub-Genre:\s*Action Strategy/);

  const clearGenre = filterBar(page).getByRole('button', { name: 'Remove Genre filter' });
  const box = await clearGenre.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(24);
  expect(box!.height).toBeGreaterThanOrEqual(24);
  await clearGenre.click();

  await expect(genreButton(page)).toHaveText(/^Genre$/);
  await expect(subGenreButton(page)).toHaveText(/^Sub-Genre$/);
  await expect(subGenreButton(page)).toBeDisabled();
  await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
});

async function expectFullyReadable(element: import('@playwright/test').Locator) {
  await expect(element).toBeInViewport({ ratio: 1 });
  const clipped = await element.evaluate((node) => node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight);
  expect(clipped, 'text is clipped').toBe(false);
}

for (const [genre, count] of [['Arcade', 29], ['Sports', 28]] as const) {
  test(`the ${genre} sub-genre grid shows every option at once, with no "More…"`, async ({ page }) => {
    await openLibrary(page);
    await chooseGenre(page, genre);
    await subGenreButton(page).click();

    const grid = page.getByRole('dialog', { name: `${genre} sub-genres` });
    // The options are toggles; the Dialog's Close button is not one of them.
    const options = grid.locator('button[aria-pressed]');
    await expect(options.first()).toHaveText(`All ${genre}`);
    await expect(options).toHaveCount(count + 1);
    for (const option of await options.all()) {
      await expectFullyReadable(option);
    }
    await expect(page.getByRole('button', { name: /More/ })).toHaveCount(0);
  });
}

test('"Platformer (Scrolling Screen)" is readable in the grid and from a tooltip on its Filter button', async ({ page }) => {
  await openLibrary(page);
  await chooseGenre(page, 'Arcade');
  await subGenreButton(page).click();

  const option = page.getByRole('dialog', { name: 'Arcade sub-genres' }).getByRole('button', { name: 'Platformer (Scrolling Screen)' });
  await expectFullyReadable(option.locator('span').first());
  await option.click();

  await expect(subGenreButton(page)).toHaveAccessibleName(/Platformer \(Scrolling Screen\)/);
  await subGenreButton(page).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Sub-Genre: Platformer (Scrolling Screen)');
});

test('a search shows as a removable Filter tag', async ({ page }) => {
  await openLibrary(page);
  await page.getByPlaceholder('QUICK SEARCH').fill('archon');

  const tag = filterBar(page).getByRole('button', { name: 'Remove search filter “archon”' });
  await expect(tag).toBeVisible();
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE} games`);

  await tag.click();
  await expect(tag).toBeHidden();
  await expect(page.getByPlaceholder('QUICK SEARCH')).toHaveValue('');
  await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
});

test('Clear removes every Filter and puts Focus on the Genre Filter button', async ({ page }) => {
  await openLibrary(page);
  await chooseGenre(page, 'Strategy');
  await subGenreButton(page).click();
  await page.getByRole('dialog', { name: 'Strategy sub-genres' }).getByRole('button', { name: 'Action Strategy' }).click();
  await page.getByPlaceholder('QUICK SEARCH').fill('archon');
  await expect(filterBar(page).getByTestId('search-filter-tag')).toBeVisible();
  await expect(genreButton(page)).toHaveText(/Genre:\s*Strategy/);
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE} games`);

  await filterBar(page).getByRole('button', { name: 'Clear', exact: true }).click();

  await expect(genreButton(page)).toHaveText(/^Genre$/);
  await expect(subGenreButton(page)).toHaveText(/^Sub-Genre$/);
  await expect(filterBar(page).getByTestId('search-filter-tag')).toHaveCount(0);
  await expect(page.getByPlaceholder('QUICK SEARCH')).toHaveValue('');
  await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE} games`);
  await expect(genreButton(page)).toBeFocused();
});

test('the Library size leaves out games hidden by the content filter', async ({ page }) => {
  await openLibrary(page, { hideAdultContent: true });
  await expect(resultCount(page)).toHaveText(`${LIBRARY_SIZE - 1} games`);

  await chooseGenre(page, 'Strategy');
  await expect(resultCount(page)).toHaveText(`1 of ${LIBRARY_SIZE - 1} games`);
});

test('the filter bar stays on one line and wraps only in a narrow window', async ({ page }) => {
  await openLibrary(page);
  await chooseGenre(page, 'Arcade');
  await subGenreButton(page).click();
  await page.getByRole('dialog', { name: 'Arcade sub-genres' }).getByRole('button', { name: 'Platformer (Scrolling Screen)' }).click();
  await page.getByPlaceholder('QUICK SEARCH').fill('archon');
  const clear = filterBar(page).getByRole('button', { name: 'Clear', exact: true });
  await expect(clear).toBeVisible();

  const rows = async () => {
    const tops = await filterBar(page).locator(':scope > *').evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().top + item.getBoundingClientRect().height / 2)));
    return new Set(tops).size;
  };
  expect(await rows()).toBe(1);

  await page.setViewportSize({ width: 600, height: 800 });
  await expect.poll(rows).toBeGreaterThan(1);
});

test('the Filter popovers close on Esc and a click outside, returning Focus to their button', async ({ page }) => {
  await openLibrary(page);
  await chooseGenre(page, 'Arcade');
  const popovers = [
    { button: genreButton(page), dialog: page.getByRole('dialog', { name: 'Genre' }) },
    { button: subGenreButton(page), dialog: page.getByRole('dialog', { name: 'Arcade sub-genres' }) },
  ];
  const closeWith: Record<string, () => Promise<void>> = {
    Esc: () => page.keyboard.press('Escape'),
    'a click outside': () => page.mouse.click(5, 700),
  };

  for (const { button, dialog } of popovers) {
    for (const [how, close] of Object.entries(closeWith)) {
      await button.click();
      await expect(dialog, how).toBeVisible();
      const popover = (await dialog.boundingBox())!;
      const opener = (await button.boundingBox())!;
      expect(popover.y, 'the popover opens under its button').toBeGreaterThanOrEqual(opener.y + opener.height);
      await close();
      await expect(dialog, how).toBeHidden();
      await expect(button, how).toBeFocused();
    }
  }
  await expect(genreButton(page)).toHaveText(/Genre:\s*Arcade/);
});

test('the ✕ beside a Filter button is its own keyboard stop', async ({ page }) => {
  await openLibrary(page);
  await chooseGenre(page, 'Strategy');
  await genreButton(page).focus();
  await page.keyboard.press('Tab');
  await expect(filterBar(page).getByRole('button', { name: 'Remove Genre filter' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(genreButton(page)).toHaveText(/^Genre$/);
  await expect(genreButton(page)).toBeFocused();
});
