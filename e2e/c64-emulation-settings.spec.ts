import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

test('C64 global and per-game settings persist independently and keyboard stays in the dialog', async ({ page }) => {
  await seedImportedAtari800Settings(page);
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
  const dialog = page.getByRole('dialog', { name: 'C64 emulation settings' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Region', { exact: true })).toBeFocused();
  await dialog.getByLabel('Region', { exact: true }).selectOption('pal');
  await dialog.getByLabel('Accurate disk drive').selectOption('true');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('detail-view')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Emulation settings', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
  await expect(dialog.getByLabel('Region', { exact: true })).toHaveValue('pal');
  await dialog.getByRole('button', { name: 'Reset overrides' }).click();
  await expect(dialog.getByLabel('Region', { exact: true })).toHaveValue('');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gb64_settings')!).c64Emulation);
  expect(saved.global.region).toBe('ntsc');
  expect(saved.games).toEqual({});
});

async function openEmulationSettings(page: Page, c64Emulation?: unknown) {
  await seedImportedAtari800Settings(page);
  if (c64Emulation) {
    await page.addInitScript(value => {
      const settings = JSON.parse(localStorage.getItem('gb64_settings')!);
      localStorage.setItem('gb64_settings', JSON.stringify({ ...settings, c64Emulation: value }));
    }, c64Emulation);
  }
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByRole('button', { name: /^List/ }).click();
  await page.locator('button[data-library-game-button]').first().click();
  await expect(page.getByTestId('detail-view')).toBeVisible();
  await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'C64 emulation settings' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('fields that inherit show the inherited value, and each Effective line names value and source once', async ({ page }) => {
  const dialog = await openEmulationSettings(page, { global: { region: 'ntsc' }, games: {} });
  const region = dialog.getByLabel('Region', { exact: true });
  await expect(region.locator('option:checked')).toHaveText('Default: NTSC');
  await expect(region).toHaveAccessibleDescription(/Effective: NTSC, from your global setting/);
  const drive = dialog.getByLabel('Accurate disk drive');
  await expect(drive.locator('option:checked')).toHaveText('Default: emulator’s choice');
  await expect(drive).toHaveAccessibleDescription(/Effective: the emulator’s own default/);

  await region.selectOption('pal');
  await expect(region).toHaveAccessibleDescription(/Effective: PAL, set for this game/);
  await expect(region.locator('option').first()).toHaveText('Default: NTSC');

  for (const line of await dialog.getByText(/^Effective:/).allTextContents()) {
    const [value, source = ''] = line.replace(/^Effective:\s*/, '').toLowerCase().split(',');
    const valueWords = value.match(/[\p{L}\d]+/gu) ?? [];
    for (const word of valueWords) expect(source.split(/[^\p{L}\d]+/u), line).not.toContain(word);
  }
});

test('the dialog speaks plainly and keeps its footnote short', async ({ page }) => {
  const dialog = await openEmulationSettings(page);
  await expect(dialog.getByText('Saved automatically.', { exact: true })).toBeVisible();
  await expect(dialog).not.toContainText(/GEMUS|virtual device traps|Derived from true-drive|Inherit global/i);
});

test('Reset overrides is disabled until the game has an Emulation override', async ({ page }) => {
  const dialog = await openEmulationSettings(page);
  const reset = dialog.getByRole('button', { name: 'Reset overrides' });
  await expect(reset).toBeDisabled();
  // Disabled but still explained: hovering says why there is nothing to reset.
  await reset.hover();
  await expect(page.getByRole('tooltip')).toHaveText(/Nothing to reset/);
  await dialog.getByLabel('Region', { exact: true }).selectOption('ntsc');
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(reset).toBeDisabled();
});
