import { test, expect, type Page } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

// ADR 0001 on the Detail page: Hover is purely visual, the wheel scrolls the
// panel under the pointer, and only keyboard or controller input moves Focus.

const themes = ['default', 'c64-edition', 'arcade-void', 'cyberpunk-crt'] as const;

async function openCommando(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((themeId) => {
    window.localStorage.setItem('gb64_settings', JSON.stringify(themeId === 'default' ? {} : { themeId }));
  }, theme);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByText('Commando').first().click();
  const detail = page.getByTestId('detail-view');
  await expect(detail).toBeVisible();
  return detail;
}

for (const theme of themes) {
  test(`${theme}: hovering Detail page buttons leaves Focus where the keyboard put it`, async ({ page }) => {
    const detail = await openCommando(page, theme);
    await page.mouse.move(2, 2);
    await page.keyboard.press('ArrowDown');
    const zone = await detail.getAttribute('data-focus-zone');

    // Several targets, so at least one differs from the keyboard Focus.
    const play = page.locator('#play-game-btn');
    if (await play.isVisible()) await play.hover();
    await page.getByRole('button', { name: 'Emulation settings', exact: true }).hover({ force: true });
    await page.getByRole('button', { name: /files/i }).first().hover({ force: true });

    await expect(detail).toHaveAttribute('data-focus-zone', zone!);
  });

  test(`${theme}: the Detail page focus ring waits for a key press and then stays`, async ({ page }) => {
    const detail = await openCommando(page, theme);
    await expect(detail).toHaveAttribute('data-focus-visible', 'false');

    await page.keyboard.press('ArrowDown');
    await expect(detail).toHaveAttribute('data-focus-visible', 'true');

    await page.mouse.move(200, 200);
    await page.mouse.move(400, 300);
    await expect(detail).toHaveAttribute('data-focus-visible', 'true');
  });

  if (theme === 'default') {
    test('a Detail page opened with the keyboard shows its focus ring at once', async ({ page }) => {
      await page.goto('/');
      await waitForAppReady(page);
      await page.getByRole('button', { name: /^List/ }).click();
      await page.locator('button[data-library-game-button]').first().focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('detail-view')).toHaveAttribute('data-focus-visible', 'true');
    });
  }

  for (const panel of ['file list', 'Information'] as const) for (const viewport of [{ width: 1604, height: 828 }, { width: 1280, height: 720 }]) {
    test(`${theme} ${viewport.width}x${viewport.height}: the wheel over the ${panel} scrolls it and leaves Focus alone`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const detail = await openCommando(page, theme);
      if (panel === 'Information') {
        await page.getByRole('button', { name: /notes|\[F3\] information/i }).last().click();
      }
      const zone = await detail.getAttribute('data-focus-zone');
      const content = panel === 'file list'
        ? detail.locator('#sidebar-files-container').getByText('NTSC Fix').first()
        : detail.getByText(/Super Joe is dropped behind enemy lines/);
      await expect(content).toBeVisible();
      const scroller = content.locator('xpath=ancestor-or-self::*[contains(@class,"overflow-y-auto")][1]');
      expect(await scroller.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);

      const box = await scroller.boundingBox();
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await page.mouse.wheel(0, 200);

      await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      await expect(detail).toHaveAttribute('data-focus-zone', zone!);
    });
  }
}
