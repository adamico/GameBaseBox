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

const header = (page: Page) => page.locator('header').first();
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
      { name: 'platform picker label', locate: (page) => page.getByLabel('Active platform').locator('xpath=preceding-sibling::span[1]') },
      { name: 'platform picker value', locate: (page) => page.getByLabel('Active platform') },
      { name: 'library size', locate: (page) => header(page).getByText(/games/i).first() },
      { name: 'search box', locate: (page) => header(page).getByRole('textbox') },
      { name: 'active view button', locate: (page) => header(page).getByRole('button', { name: /^Grid/ }) },
      { name: 'inactive view button', locate: (page) => header(page).getByRole('button', { name: /^List/ }) },
      { name: 'inactive view key hint', locate: (page) => header(page).getByRole('button', { name: /^List/ }).locator('span') },
      { name: 'exit icon', locate: (page) => header(page).getByTitle(/exit/i), kind: 'non-text' },
      { name: 'genre label', locate: (page) => header(page).getByText(/^genre$/i) },
      { name: 'genre button', locate: (page) => header(page).getByText(/^genre$/i).locator('xpath=following-sibling::div[1]/button[1]') },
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
