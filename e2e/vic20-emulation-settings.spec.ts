import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

/** Makes VIC-20 the active platform, so the Detail top bar shows its Emulation settings. */
async function seedVic20(page: Page, vic20Emulation?: unknown) {
  await seedImportedAtari800Settings(page);
  await page.addInitScript(value => {
    const settings = JSON.parse(localStorage.getItem('gb64_settings')!);
    const c64 = settings.platformSettings.c64;
    settings.platformSettings.c64 = { ...c64, library: { ...c64.library, active: false } };
    settings.platformSettings.vic20 = {
      library: { ...c64.library, platformId: 'vic20', sqliteScope: 'vic20', sourceMdbPath: 'D:/GB20/GB20.mdb', gameCount: 2000, active: true },
      folders: { ...c64.folders, platformId: 'vic20', gamesPath: 'D:/GB20/Games' },
      emulator: { platformId: 'vic20', preferredEmulatorProfileId: 'vice-vic20', executablePaths: { 'vice-vic20': 'C:/VICE/xvic.exe' }, corePaths: {} },
      navigation: c64.navigation,
    };
    localStorage.setItem('gb64_settings', JSON.stringify({
      ...settings, activePlatformId: 'vic20', lastUsedPlatformId: 'vic20', ...(value ? { vic20Emulation: value } : {}),
    }));
  }, vic20Emulation);
}

async function openDetail(page: Page) {
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByRole('button', { name: /^List/ }).click();
  await page.locator('button[data-library-game-button]').first().click();
  await expect(page.getByTestId('detail-view')).toBeVisible();
}

async function openEmulationSettings(page: Page, vic20Emulation?: unknown) {
  await seedVic20(page, vic20Emulation);
  await openDetail(page);
  await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'VIC-20 emulation settings' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('the VIC-20 Emulation settings button matches the Library button in the Detail top bar', async ({ page }) => {
  await seedVic20(page);
  await openDetail(page);
  const button = page.getByRole('button', { name: 'Emulation settings', exact: true });
  await expect(button).toHaveAttribute('id', 'vic20-emulation-settings');
  await expect(button.locator('svg')).toHaveCount(1);
  const library = page.getByTestId('detail-view').getByRole('button', { name: /Library/ }).first();
  const [buttonBox, libraryBox] = [await button.boundingBox(), await library.boundingBox()];
  expect(buttonBox!.height).toBe(libraryBox!.height);
  const style = (locator: typeof button) => locator.evaluate(element => {
    const computed = getComputedStyle(element);
    return { font: computed.fontSize, weight: computed.fontWeight, transform: computed.textTransform, radius: computed.borderRadius };
  });
  expect(await style(button)).toEqual(await style(library));
});

test('VIC-20 global and per-game settings persist independently and keyboard stays in the dialog', async ({ page }) => {
  await seedVic20(page);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Platforms', exact: true }).click();
  await page.getByLabel('Region', { exact: true }).selectOption('ntsc');
  await page.getByRole('button', { name: /Back to Library/ }).click();
  await page.getByRole('button', { name: /^List/ }).click();
  await page.locator('button[data-library-game-button]').first().click();
  await expect(page.getByTestId('detail-view')).toBeVisible();
  await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'VIC-20 emulation settings' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Region', { exact: true })).toBeFocused();
  await dialog.getByLabel('Region', { exact: true }).selectOption('pal');
  await dialog.getByLabel('Memory expansion').selectOption('8k');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('detail-view')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Emulation settings', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
  await expect(dialog.getByLabel('Region', { exact: true })).toHaveValue('pal');
  await expect(dialog.getByLabel('Memory expansion')).toHaveValue('8k');
  await dialog.getByRole('button', { name: 'Reset overrides' }).click();
  await expect(dialog.getByLabel('Region', { exact: true })).toHaveValue('');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gb64_settings')!).vic20Emulation);
  expect(saved.global.region).toBe('ntsc');
  expect(saved.games).toEqual({});
});

test('the VIC-20 dialog speaks plainly and keeps its footnote short', async ({ page }) => {
  const dialog = await openEmulationSettings(page);
  await expect(dialog.getByText('Saved automatically.', { exact: true })).toBeVisible();
  await expect(dialog).not.toContainText(/GEMUS|virtual device traps|Derived from true-drive|Inherit global|embedded play/i);
});

test('VIC-20 Reset overrides is disabled until the game has an Emulation override', async ({ page }) => {
  const dialog = await openEmulationSettings(page);
  const reset = dialog.getByRole('button', { name: 'Reset overrides' });
  await expect(reset).toBeDisabled();
  // Disabled but still explained: hovering says why there is nothing to reset.
  await reset.hover();
  await expect(page.getByRole('tooltip')).toHaveText(/Nothing to reset/);
  await dialog.getByLabel('Memory expansion').selectOption('16k');
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(reset).toBeDisabled();
});
