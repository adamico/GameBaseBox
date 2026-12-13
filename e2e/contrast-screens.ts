/**
 * Screens covered by the rendered contrast check (e2e/contrast.spec.ts), which
 * runs every screen below in every Theme. See e2e/contrast-harness.ts for how
 * a measurement is taken.
 *
 * To add a screen:
 * 1. Append an entry to CONTRAST_SCREENS.
 * 2. `open` navigates to the screen. The Theme and the imported-platform
 *    settings are already in place as init scripts, so start with
 *    `await openLibrary(page)` and click through from there.
 * 3. `targets` lists the elements to measure. Point each at the innermost
 *    element that carries the text colour. Use `kind: 'non-text'` for icons
 *    and other graphics that only need 3:1. A target may be skipped in a
 *    Theme that does not draw it with `themes`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { ContrastKind, ThemeId } from './contrast-harness';
import { waitForAppReady } from './test-helpers';

export interface ContrastTarget {
  name: string;
  locate: (page: Page) => Locator;
  kind?: ContrastKind;
  /** Themes that draw this target; all of them when omitted. */
  themes?: readonly ThemeId[];
}

export interface ContrastScreen {
  name: string;
  open: (page: Page) => Promise<void>;
  targets: ContrastTarget[];
}

export async function openLibrary(page: Page) {
  await page.goto('/');
  await waitForAppReady(page);
}

async function openListView(page: Page) {
  await openLibrary(page);
  await page.getByRole('button', { name: /^List/ }).click();
  await expect(page.getByTestId('theme-list-view')).toBeVisible();
  await expect(listRows(page).nth(2)).toBeVisible();
}

const dialog = (page: Page) => page.getByRole('dialog', { name: 'C64 emulation settings' });
const header = (page: Page) => page.getByTestId('library-header');
const settingsMenu = (page: Page) => page.getByRole('navigation', { name: /categories/i });
const themeCard = (page: Page) => page.locator('.settings-card', { has: page.getByRole('button', { name: 'Arcade Void' }) });
const filterBar = (page: Page) => page.getByTestId('filter-bar');
const letterJump = (page: Page) => page.getByRole('navigation', { name: 'Letter jump' });
const popover = (page: Page) => page.getByRole('dialog', { name: 'Arcade sub-genres' });
const c64Cards = (page: Page) => page.getByTestId('c64-rom-card');
const c64FocusedCard = (page: Page) => c64Cards(page).and(page.locator('[data-focused="true"]'));
const c64IdleCard = (page: Page) => c64Cards(page).and(page.locator('[data-focused="false"]')).first();
const detailTopBar = (page: Page) => page.getByTestId('detail-top-bar');
const detailTabs = (page: Page) => page.getByRole('tablist', { name: 'Game details' });
const listRows = (page: Page) => page.getByTestId('theme-list-view').locator('tbody tr:has([data-library-game-button])');

function listRowTargets(rowName: string, row: (page: Page) => Locator): ContrastTarget[] {
  return [
    { name: `${rowName} number`, locate: (page) => row(page).locator('td').nth(0) },
    { name: `${rowName} favourite mark`, locate: (page) => row(page).locator('td').nth(1).locator('span[aria-label]') },
    { name: `${rowName} title`, locate: (page) => row(page).locator('[data-library-game-button]') },
    { name: `${rowName} year`, locate: (page) => row(page).locator('td').nth(2) },
    { name: `${rowName} publisher`, locate: (page) => row(page).locator('td').nth(3) },
    { name: `${rowName} genre`, locate: (page) => row(page).locator('td').nth(4).locator('span') },
    { name: `${rowName} system`, locate: (page) => row(page).locator('td').nth(5) },
  ];
}

export const CONTRAST_SCREENS: ContrastScreen[] = [
  {
    name: 'library header',
    open: openLibrary,
    targets: [
      { name: 'subtitle', locate: (page) => header(page).getByText('GameBase Box', { exact: true }) },
      { name: 'search box', locate: (page) => header(page).getByRole('textbox') },
      { name: 'active view toggle', locate: (page) => header(page).getByRole('button', { name: 'Grid', exact: true }) },
      { name: 'inactive view toggle', locate: (page) => header(page).getByRole('button', { name: 'List', exact: true }) },
      { name: 'view key hint', locate: (page) => header(page).locator('kbd') },
      { name: 'random game icon', locate: (page) => header(page).getByRole('button', { name: 'Random Game' }), kind: 'non-text' },
      { name: 'settings icon', locate: (page) => header(page).getByRole('button', { name: 'Settings' }), kind: 'non-text' },
      { name: 'exit icon', locate: (page) => header(page).getByRole('button', { name: 'Exit Application' }), kind: 'non-text' },
      { name: 'empty genre Filter button', locate: (page) => filterBar(page).getByRole('button', { name: /^Genre/ }).locator('span').first() },
      { name: 'disabled sub-genre Filter button', locate: (page) => filterBar(page).getByRole('button', { name: /^Sub-Genre/ }).locator('span').first() },
      { name: 'Library size', locate: (page) => filterBar(page).getByTestId('result-count') },
    ],
  },
  {
    name: 'filter bar with Filters',
    open: async (page) => {
      await openLibrary(page);
      await filterBar(page).getByRole('button', { name: /^Genre/ }).click();
      await page.getByRole('dialog', { name: 'Genre' }).getByRole('button', { name: 'Arcade', exact: true }).click();
      await header(page).getByRole('textbox').fill('archon');
      await expect(filterBar(page).getByTestId('search-filter-tag')).toBeVisible();
      await page.mouse.move(0, 0);
    },
    targets: [
      { name: '"Genre:" label', locate: (page) => filterBar(page).getByRole('button', { name: /^Genre/ }).locator('span').first() },
      { name: 'genre value', locate: (page) => filterBar(page).getByRole('button', { name: /^Genre/ }).locator('span').nth(1) },
      { name: 'genre chevron', locate: (page) => filterBar(page).getByRole('button', { name: /^Genre/ }).locator('svg'), kind: 'non-text' },
      { name: 'genre ✕', locate: (page) => filterBar(page).getByRole('button', { name: 'Remove Genre filter' }), kind: 'non-text' },
      { name: 'sub-genre Filter button', locate: (page) => filterBar(page).getByRole('button', { name: /^Sub-Genre/ }).locator('span').first() },
      { name: 'search Filter tag', locate: (page) => filterBar(page).getByTestId('search-filter-tag').locator('span') },
      { name: 'Result count', locate: (page) => filterBar(page).getByTestId('result-count') },
      { name: 'Clear', locate: (page) => filterBar(page).getByRole('button', { name: 'Clear', exact: true }) },
    ],
  },
  {
    name: 'A–Z bar',
    open: async (page) => {
      await openLibrary(page);
      await letterJump(page).getByRole('button', { name: 'C', exact: true }).click();
      await expect(letterJump(page).getByRole('button', { name: 'C', exact: true })).toHaveAttribute('aria-current', 'location');
      await page.mouse.move(400, 400);
    },
    targets: [
      { name: 'letter', locate: (page) => letterJump(page).getByRole('button', { name: 'A', exact: true }) },
      { name: 'last jumped letter', locate: (page) => letterJump(page).getByRole('button', { name: 'C', exact: true }) },
    ],
  },
  {
    name: 'sub-genre popover',
    open: async (page) => {
      await openLibrary(page);
      await filterBar(page).getByRole('button', { name: /^Genre/ }).click();
      await page.getByRole('dialog', { name: 'Genre' }).getByRole('button', { name: 'Arcade', exact: true }).click();
      await filterBar(page).getByRole('button', { name: /^Sub-Genre/ }).click();
      await page.getByRole('dialog', { name: 'Arcade sub-genres' }).getByRole('button', { name: 'Pac Man' }).click();
      await filterBar(page).getByRole('button', { name: /^Sub-Genre/ }).click();
      await expect(popover(page)).toBeVisible();
    },
    targets: [
      { name: 'popover title', locate: (page) => popover(page).getByRole('heading') },
      { name: '"All …" option', locate: (page) => popover(page).getByRole('button', { name: 'All Arcade' }).locator('span') },
      { name: 'option', locate: (page) => popover(page).getByRole('button', { name: 'Tetris' }).locator('span') },
      { name: 'selected option', locate: (page) => popover(page).getByRole('button', { name: 'Pac Man' }).locator('span') },
    ],
  },
  {
    name: 'library header tooltip',
    open: async (page) => {
      await openLibrary(page);
      // Keyboard focus opens the tooltip and keeps it open while the harness moves the mouse away.
      await header(page).getByRole('textbox').focus();
      await page.keyboard.press('Shift+Tab');
      await header(page).getByRole('button', { name: 'Settings' }).focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
    },
    targets: [{ name: 'settings tooltip', locate: (page) => page.getByRole('tooltip') }],
  },
  {
    name: 'platform picker',
    open: async (page) => {
      // The picker shows its label from the 2xl breakpoint.
      await page.setViewportSize({ width: 1920, height: 1080 });
      await openLibrary(page);
    },
    targets: [
      { name: 'platform picker label', locate: (page) => header(page).getByTestId('platform-switcher').locator('span').first() },
      { name: 'platform picker value', locate: (page) => header(page).getByLabel('Active platform') },
    ],
  },
  {
    name: 'emulation settings dialog',
    open: async (page) => {
      await openListView(page);
      await listRows(page).first().locator('[data-library-game-button]').click();
      await page.getByRole('button', { name: 'Emulation settings', exact: true }).click();
      await expect(dialog(page)).toBeVisible();
      // An Emulation override enables Reset overrides, so it is measured enabled.
      await dialog(page).getByLabel('Region', { exact: true }).selectOption('ntsc');
      await expect(dialog(page).getByRole('button', { name: 'Reset overrides' })).toBeEnabled();
      // Leave the Region field so its select is measured without the focus ring.
      await dialog(page).getByRole('heading').click();
    },
    targets: [
      { name: 'dialog title', locate: (page) => dialog(page).getByRole('heading') },
      { name: 'dialog close icon', locate: (page) => dialog(page).getByRole('button', { name: 'Close' }), kind: 'non-text' },
      { name: 'legend', locate: (page) => dialog(page).locator('legend') },
      { name: 'field label', locate: (page) => dialog(page).getByText('Region', { exact: true }) },
      { name: 'field help', locate: (page) => dialog(page).getByText(/^PAL for European games/) },
      { name: 'field value', locate: (page) => dialog(page).getByLabel('Region', { exact: true }) },
      { name: 'inherited field value', locate: (page) => dialog(page).getByLabel('Accurate disk drive') },
      { name: 'Effective line', locate: (page) => dialog(page).getByText(/^Effective: NTSC/) },
      { name: 'Reset overrides', locate: (page) => dialog(page).getByRole('button', { name: 'Reset overrides' }) },
      { name: 'dialog note', locate: (page) => dialog(page).getByText('Saved automatically.', { exact: true }) },
    ],
  },
  {
    name: 'settings cards',
    open: async (page) => {
      await openLibrary(page);
      await header(page).getByRole('button', { name: 'Settings' }).click();
      await expect(settingsMenu(page)).toBeVisible();
      // A key press moves Focus from the category menu onto the Theme card.
      await page.keyboard.press('ArrowRight');
      await expect(themeCard(page)).toHaveClass(/settings-card-focused/);
    },
    targets: [
      { name: 'active category', locate: (page) => settingsMenu(page).locator('[aria-current="page"] span') },
      { name: 'inactive category', locate: (page) => settingsMenu(page).locator('button:not([aria-current]) span').first() },
      { name: 'category icon', locate: (page) => settingsMenu(page).locator('button:not([aria-current]) svg').first(), kind: 'non-text' },
      { name: 'focused card title', locate: (page) => themeCard(page).locator('div').first() },
      { name: 'focused card description', locate: (page) => themeCard(page).locator('p') },
      { name: 'focused card selected option', locate: (page) => themeCard(page).getByRole('button', { pressed: true }).locator('span').first() },
      { name: 'focused card option', locate: (page) => themeCard(page).getByRole('button', { pressed: false }).first().locator('span').first() },
      { name: 'card description', locate: (page) => page.getByRole('button', { name: /^Sound set:/ }).locator('span') },
    ],
  },
  {
    name: 'C64 Edition library tiles',
    open: async (page) => {
      await openLibrary(page);
      // Only C64 Edition draws these tiles; the targets are skipped in other Themes.
      const themeId = await page.evaluate(() => JSON.parse(localStorage.getItem('gb64_settings') ?? '{}').themeId);
      if (themeId !== 'c64-edition') return;
      await expect(c64Cards(page).nth(1)).toBeVisible();
      await page.keyboard.press('ArrowRight');
      await expect(c64FocusedCard(page)).toHaveCount(1);
    },
    targets: [
      { name: 'focused tile title', locate: (page) => c64FocusedCard(page).getByTestId('c64-focused-title'), themes: ['c64-edition'] },
      { name: 'focused tile year', locate: (page) => c64FocusedCard(page).getByTestId('c64-tile-year'), themes: ['c64-edition'] },
      { name: 'focused tile heart', locate: (page) => c64FocusedCard(page).getByTestId('c64-favorite-button'), kind: 'non-text', themes: ['c64-edition'] },
      { name: 'idle tile title', locate: (page) => c64IdleCard(page).getByTestId('c64-tile-title'), themes: ['c64-edition'] },
      { name: 'idle tile year', locate: (page) => c64IdleCard(page).getByTestId('c64-tile-year'), themes: ['c64-edition'] },
      { name: 'idle tile heart', locate: (page) => c64IdleCard(page).getByTestId('c64-favorite-button'), kind: 'non-text', themes: ['c64-edition'] },
    ],
  },
  {
    name: 'Detail page top bar and tabs',
    open: async (page) => {
      await openLibrary(page);
      // Commando has extras, so the top bar shows both of its tabs.
      await page.getByText('Commando').first().click();
      await expect(detailTopBar(page)).toBeVisible();
    },
    targets: [
      { name: 'Library button', locate: (page) => detailTopBar(page).getByRole('button', { name: /library/i }).locator('span') },
      { name: 'Library button icon', locate: (page) => detailTopBar(page).getByRole('button', { name: /library/i }), kind: 'non-text' },
      { name: 'logo subtitle', locate: (page) => detailTopBar(page).getByText('GameBase Box', { exact: true }) },
      { name: 'selected top tab', locate: (page) => detailTopBar(page).getByRole('tab', { selected: true }).locator('[data-tab-label]') },
      { name: 'top tab', locate: (page) => detailTopBar(page).getByRole('tab', { selected: false }).first().locator('[data-tab-label]') },
      { name: 'favourite icon', locate: (page) => detailTopBar(page).getByRole('button', { name: /favorites/i }), kind: 'non-text' },
      { name: 'selected sidebar tab', locate: (page) => detailTabs(page).getByRole('tab', { selected: true }).locator('[data-tab-label]') },
      { name: 'sidebar tab', locate: (page) => detailTabs(page).getByRole('tab', { selected: false }).first().locator('[data-tab-label]') },
    ],
  },
  {
    name: 'library list rows',
    open: openListView,
    targets: [
      { name: 'column heading', locate: (page) => page.getByRole('columnheader', { name: 'Year' }).getByRole('button') },
      ...listRowTargets('focused row', (page) => listRows(page).and(page.locator('[data-focused="true"]'))),
      ...listRowTargets('row', (page) => listRows(page).and(page.locator('[data-focused="false"]')).nth(1)),
    ],
  },
];
