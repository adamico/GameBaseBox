import { test, expect, Locator, Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

const THEMES = ['arcade-void', 'cyberpunk-crt', 'c64-edition'] as const;

async function useTheme(page: Page, themeId: string) {
  await page.addInitScript((id) => {
    const saved = JSON.parse(window.localStorage.getItem('gb64_settings') ?? '{}');
    window.localStorage.setItem('gb64_settings', JSON.stringify({ ...saved, themeId: id }));
  }, themeId);
}

function toRgb(hex: string) {
  const value = hex.trim().replace('#', '');
  const [r, g, b] = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

async function themeColors(page: Page) {
  const colors = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      background: root.getPropertyValue('--theme-background'),
      surface: root.getPropertyValue('--theme-surface'),
      text: root.getPropertyValue('--theme-text'),
      colorScheme: root.colorScheme,
    };
  });
  return {
    background: toRgb(colors.background),
    surface: toRgb(colors.surface),
    text: toRgb(colors.text),
    colorScheme: colors.colorScheme,
  };
}

/** What the closed dropdown draws: its box, its text and its chevron. */
async function drawnDropdown(select: Locator) {
  return select.evaluate(async (element) => {
    // Let colour transitions from the Theme switch at startup settle first.
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    const style = getComputedStyle(element);
    const option = element.querySelector('option');
    const optionStyle = option ? getComputedStyle(option) : null;
    return {
      appearance: style.appearance,
      background: style.backgroundColor,
      chevron: style.backgroundImage,
      text: style.color,
      optionBackground: optionStyle?.backgroundColor,
      optionText: optionStyle?.color,
    };
  });
}

async function expectThemed(page: Page, select: Locator) {
  const theme = await themeColors(page);
  const drawn = await drawnDropdown(select);
  expect(drawn.appearance).toBe('none');
  expect([theme.background, theme.surface]).toContain(drawn.background);
  expect(drawn.text).toBe(theme.text);
  // The chevron is drawn in the theme's text colour, not left to the platform.
  expect(drawn.chevron).toContain(theme.text);
  // The open list is themed too.
  expect([theme.background, theme.surface]).toContain(drawn.optionBackground);
  expect(drawn.optionText).toBe(theme.text);
}

for (const themeId of THEMES) {
  test.describe(`dropdowns in ${themeId}`, () => {
    test.beforeEach(async ({ page }) => {
      await seedImportedAtari800Settings(page);
      await useTheme(page, themeId);
      await page.goto('/');
      await waitForAppReady(page);
      // The Theme's colours are applied after hydration, which can land after the splash check.
      await expect(page.locator('html')).toHaveAttribute('data-theme', themeId);
    });

    test('the page asks the platform for a dark open list', async ({ page }) => {
      expect((await themeColors(page)).colorScheme).toBe('dark');
    });

    test('the platform picker is themed', async ({ page }) => {
      await expectThemed(page, page.getByLabel('Active platform'));
    });

    test('the language and C64 emulation dropdowns in Settings are themed', async ({ page }) => {
      await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
      await page.getByRole('button', { name: /Theme & UI/ }).click();
      await expectThemed(page, page.getByRole('combobox', { name: 'Language' }));

      await page.getByRole('button', { name: /C64 Platform Paths/ }).click();
      await expectThemed(page, page.getByLabel('Region', { exact: true }));
    });

    test('the database setup GameBase picker is themed', async ({ page }) => {
      await page.getByLabel('Active platform').selectOption('atari2600');
      await expect(page.getByRole('heading', { name: /Build Your Atari 2600 Database/ })).toBeVisible();
      await expectThemed(page, page.getByRole('combobox').filter({ has: page.locator('option[value="atari2600"]') }).last());
    });
  });
}

test('keyboard selection in a themed dropdown works as before', async ({ page }) => {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /C64 Platform Paths/ }).click();
  const region = page.getByLabel('Region', { exact: true });
  await region.focus();
  await expect(region).toHaveValue('');
  await page.keyboard.press('ArrowDown');
  await expect(region).not.toHaveValue('');
  await page.keyboard.press('ArrowUp');
  await expect(region).toHaveValue('');
});
