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

// The sub-genre picker opens only when a genre has more than 11 sub-genres,
// which the browser-mode sample Library never has; its Dialog behaviour is
// covered in src/components/SubGenrePickerModal.test.tsx instead.
const CASES: DialogCase[] = [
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
