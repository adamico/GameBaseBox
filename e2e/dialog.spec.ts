import { test, expect, type Locator, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

interface DialogCase {
  name: string;
  /** Opens the Dialog with a click and returns the control that opened it. */
  open: (page: Page) => Promise<Locator>;
  dialog: (page: Page) => Locator;
}

async function openLibrary(page: Page) {
  await seedImportedAtari800Settings(page);
  await page.goto('/');
  await waitForAppReady(page);
}

async function openBigBoxLibrary(page: Page) {
  await seedImportedAtari800Settings(page);
  await page.addInitScript(() => {
    const settings = JSON.parse(localStorage.getItem('gb64_settings')!);
    localStorage.setItem('gb64_settings', JSON.stringify({ ...settings, isFullscreen: true, showLaunchSplash: false }));
  });
  await page.goto('/');
  await waitForAppReady(page);
}

// The filter bar's genre and sub-genre popovers are covered in filter-bar.spec.ts.
const CASES: DialogCase[] = [
  {
    name: 'Settings',
    open: async (page) => {
      const opener = page.getByTestId('library-header').getByRole('button', { name: 'Settings', exact: true });
      if (!(await opener.isVisible())) await openLibrary(page);
      await opener.click();
      return opener;
    },
    dialog: (page) => page.getByRole('dialog', { name: 'Settings' }),
  },
  {
    name: 'BigBox sub-genre picker',
    open: async (page) => {
      const more = page.getByRole('button', { name: /^More/ });
      if (!(await more.isVisible())) {
        await openBigBoxLibrary(page);
        // Arcade has more sub-genres than the header row shows.
        await page.getByRole('button', { name: 'Arcade', exact: true }).click();
      }
      await more.click();
      return more;
    },
    dialog: (page) => page.getByRole('dialog', { name: 'Arcade Sub-Genres' }),
  },
  {
    name: 'emulation settings',
    open: async (page) => {
      if (!(await page.getByTestId('detail-view').isVisible())) {
        await openLibrary(page);
        await page.getByRole('button', { name: /^List/ }).click();
        await page.locator('button[data-library-game-button]').first().click();
        await expect(page.getByTestId('detail-view')).toBeVisible();
      }
      const opener = page.getByRole('button', { name: 'Emulation settings', exact: true });
      await opener.click();
      return opener;
    },
    dialog: (page) => page.getByRole('dialog', { name: 'C64 emulation settings' }),
  },
];

for (const { name, open, dialog } of CASES) {
  test(`the ${name} dialog closes on Esc, a click outside and Close, returning Focus to its opener`, async ({ page }) => {
    const closeWith: Record<string, () => Promise<void>> = {
      Esc: () => page.keyboard.press('Escape'),
      'a click outside': () => page.mouse.click(5, 5),
      Close: () => dialog(page).getByRole('button', { name: 'Close' }).click(),
    };
    for (const [how, close] of Object.entries(closeWith)) {
      const opener = await open(page);
      await expect(dialog(page), how).toBeVisible();
      await close();
      await expect(dialog(page), how).toBeHidden();
      await expect(opener, how).toBeFocused();
    }
  });

  test(`Tab stays inside the ${name} dialog`, async ({ page }) => {
    await open(page);
    const panel = dialog(page);
    await expect(panel).toBeVisible();
    const controls = await panel.locator('button:visible, select:visible, input:visible').count();
    for (let step = 0; step < controls + 2; step++) {
      await page.keyboard.press('Tab');
      expect(await panel.evaluate((element) => element.contains(document.activeElement)), `Tab ${step + 1}`).toBe(true);
    }
    for (let step = 0; step < 3; step++) {
      await page.keyboard.press('Shift+Tab');
      expect(await panel.evaluate((element) => element.contains(document.activeElement)), `Shift+Tab ${step + 1}`).toBe(true);
    }
  });
}
