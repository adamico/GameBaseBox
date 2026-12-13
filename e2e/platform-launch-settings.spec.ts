import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

async function openPlatformsSettings(page: Page) {
  await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
  await page.getByRole('navigation', { name: /categories/i }).getByRole('button', { name: 'Platforms' }).click();
}

test.describe('Platforms settings', () => {
  test.beforeEach(async ({ page }) => {
    await seedImportedAtari800Settings(page);
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('has one Platforms category that lists every imported Platform', async ({ page }) => {
    await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
    const menu = page.getByRole('navigation', { name: /categories/i });
    await expect(menu.getByRole('button', { name: /platform/i })).toHaveText(['Platforms']);

    await menu.getByRole('button', { name: 'Platforms' }).click();
    const platforms = page.getByRole('list', { name: 'Imported platforms' }).getByRole('button');
    await expect(platforms).toHaveText(['Commodore 64', 'Atari 800']);
    await expect(page.getByRole('button', { name: 'Commodore 64', pressed: true })).toBeVisible();
  });

  test('shows RetroArch Atari800 and Altirra controls only for Atari 800', async ({ page }) => {
    await openPlatformsSettings(page);

    const viceInput = page.getByPlaceholder('e.g. C:/VICE/x64sc.exe');
    await viceInput.scrollIntoViewIfNeeded();
    await expect(page.getByText('VICE Executable (x64sc.exe)')).toBeAttached();
    await expect(page.getByText('RetroArch Atari800 Core')).toBeHidden();
    await expect(page.getByText('Altirra Executable (Altirra64.exe)')).toBeHidden();

    await page.getByRole('button', { name: 'Atari 800' }).click();

    const retroarchCoreInput = page.getByPlaceholder('e.g. C:/RetroArch/cores/atari800_libretro.dll');
    await retroarchCoreInput.scrollIntoViewIfNeeded();
    await expect(page.getByText('RetroArch Atari800 Core')).toBeAttached();

    const altirraInput = page.getByPlaceholder('e.g. C:/Altirra/Altirra64.exe');
    await altirraInput.scrollIntoViewIfNeeded();
    await expect(page.getByText('Altirra Executable (Altirra64.exe)')).toBeAttached();

    await expect(retroarchCoreInput).toHaveValue('C:/RetroArch/cores/atari800_libretro.dll');
    await expect(altirraInput).toHaveValue('C:/Altirra/Altirra64.exe');
    await expect(page.getByText('VICE Executable (x64sc.exe)')).toBeHidden();
  });
});
