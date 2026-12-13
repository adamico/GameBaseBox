import { test, expect, type Page } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

async function openSettings(page: Page) {
  await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
}

test.describe('Settings Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('opens with DOM focus on the focused category, so only one focus ring shows', async ({ page }) => {
    await openSettings(page);
    const categories = page.getByRole('navigation', { name: /categories/i });
    const isActive = (name: string) => categories.getByRole('button', { name }).evaluate((element) => element === document.activeElement);
    expect(await isActive('Theme & UI')).toBe(true);
    await page.keyboard.press('ArrowDown');
    await expect(categories.getByRole('button', { name: 'Display & Video' })).toBeFocused();
  });

  test('has no Save button', async ({ page }) => {
    await openSettings(page);
    await expect(page.getByRole('button', { name: /save/i })).toHaveCount(0);
  });

  test('applies Theme and sound set immediately and keeps them after a reload', async ({ page }) => {
    await openSettings(page);

    await page.getByRole('button', { name: 'Cyberpunk CRT' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'cyberpunk-crt');
    await expect(page.getByRole('status')).toHaveText(/saved/i);

    const soundSet = page.getByRole('button', { name: /^Sound set:/ });
    await expect(soundSet).toContainText('Original samples');
    await soundSet.click();
    await expect(soundSet).toContainText('Synthesized retro');

    await page.reload();
    await waitForAppReady(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'cyberpunk-crt');
    await openSettings(page);
    await expect(page.getByRole('button', { name: /^Sound set:/ })).toContainText('Synthesized retro');
  });

  test('applies the language immediately and keeps it after a reload', async ({ page }) => {
    await openSettings(page);
    await page.getByLabel('Language').selectOption('de');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');

    await page.reload();
    await waitForAppReady(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });

  test('keeps the version in About & Credits and drops the filler', async ({ page }) => {
    await openSettings(page);
    await expect(page.getByText(/system status/i)).toHaveCount(0);
    await expect(page.getByText(/detail view layout/i)).toHaveCount(0);
    await page.getByRole('button', { name: /About/ }).click();
    await expect(page.getByRole('heading', { name: /^GBBox v\d+\.\d+\.\d+/ })).toBeVisible();
  });

  test('has no emoji in the category menu or section headers', async ({ page }) => {
    await openSettings(page);
    const emoji = /\p{Extended_Pictographic}/u;
    const categories = page.getByRole('navigation', { name: /categories/i }).getByRole('button');
    await expect(categories.first()).toBeVisible();
    for (const text of await categories.allInnerTexts()) expect(text).not.toMatch(emoji);
    for (const tab of ['Display', 'Media', 'Content', 'Theme']) {
      await page.getByRole('navigation', { name: /categories/i }).getByRole('button', { name: new RegExp(tab) }).click();
      for (const text of await page.locator('.theme-panel').allInnerTexts()) expect(text).not.toMatch(emoji);
    }
    await expect(page.getByRole('heading', { name: /settings/i })).not.toHaveText(emoji);
  });
});

test('saves a platform path as it is typed and restores it after a reload', async ({ page }) => {
  await page.goto('/');
  await waitForAppReady(page);
  await openSettings(page);

  await page.getByRole('button', { name: 'Platforms', exact: true }).click();
  const extrasFolderInput = page.getByText('Extras folder').locator('..').getByRole('textbox');
  await extrasFolderInput.scrollIntoViewIfNeeded();
  await extrasFolderInput.fill('/tmp/gb64-e2e-extras');

  await page.reload();
  await waitForAppReady(page);

  await openSettings(page);
  await page.getByRole('button', { name: 'Platforms', exact: true }).click();
  const reloadedInput = page.getByText('Extras folder').locator('..').getByRole('textbox');
  await reloadedInput.scrollIntoViewIfNeeded();
  await expect(reloadedInput).toHaveValue('/tmp/gb64-e2e-extras');
});
