import { test, expect } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

test.describe('Search Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('search shows matching results and narrows an active genre Filter', async ({ page }) => {
    const searchInput = page.getByPlaceholder('QUICK SEARCH');
    await searchInput.fill('Commando');

    await expect(page.getByTitle('Commando')).toBeVisible();
    await expect(page.getByTitle('Archon: The Light and the Dark')).not.toBeVisible();

    await searchInput.fill('');
    await expect(page.getByTitle('Archon: The Light and the Dark')).toBeVisible();
    await expect(page.getByTitle('Commando')).toBeVisible();

    await page.getByTestId('filter-bar').getByRole('button', { name: /^Genre/ }).click();
    await page.getByRole('dialog', { name: 'Genre' }).getByRole('button', { name: 'Strategy', exact: true }).click();
    await expect(page.getByTitle('Archon: The Light and the Dark')).toBeVisible();
    await expect(page.getByTitle('Commando')).not.toBeVisible();

    // Commando is not a Strategy game, so searching for it inside the genre finds nothing.
    await searchInput.fill('Commando');
    await expect(page.getByTestId('filter-bar').getByTestId('result-count')).toHaveText(/^0 of \d+ games$/);
    await expect(page.getByTitle('Archon: The Light and the Dark')).not.toBeVisible();
  });
});
