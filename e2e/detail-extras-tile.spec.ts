import { test, expect, type Page } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

// Extras & documents is the last tile of the Detail page's media strip (no top bar tabs),
// and the extras view is one vertical scroll area with nothing squeezed into its own box.
const themes = ['default', 'c64-edition', 'arcade-void', 'cyberpunk-crt'] as const;
const viewports = [
  { width: 1604, height: 828 },
  { width: 1280, height: 720 },
];

async function openCommando(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((themeId) => {
    window.localStorage.setItem(
      'gb64_settings',
      JSON.stringify(themeId === 'default' ? { isFullscreen: true } : { themeId, isFullscreen: true }),
    );
  }, theme);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByText('Commando').first().click();
  await expect(page.getByTestId('detail-view')).toBeVisible();
}

for (const theme of themes) {
  test(`${theme}: the extras tile replaces the top bar tabs and toggles with the media`, async ({ page }) => {
    await page.setViewportSize(viewports[0]);
    await openCommando(page, theme);
    await expect(page.getByTestId('detail-top-bar').getByRole('tab')).toHaveCount(0);

    const tile = page.getByTestId('extras-tile');
    await expect(tile).toBeVisible();
    await expect(tile).toContainText(/Extras & Documents/i);
    await expect(tile).toHaveAttribute('aria-pressed', 'false');

    await tile.click();
    await expect(tile).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('extras-scroll-area')).toBeVisible();

    // LB / RB, or ] and [ on the keyboard, toggle back to the media and again to the extras.
    await page.keyboard.press(']');
    await expect(tile).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('extras-scroll-area')).toHaveCount(0);
    await page.keyboard.press('[');
    await expect(tile).toHaveAttribute('aria-pressed', 'true');

    await expect(page.getByTestId('bigbox-footer')).toContainText(/LB \/ RB\s*Extras & Documents/i);
  });

  for (const viewport of viewports) {
    test(`${theme} ${viewport.width}x${viewport.height}: the extras view is one scroll area with a real viewer`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openCommando(page, theme);
      await page.getByTestId('extras-tile').click();
      const area = page.getByTestId('extras-scroll-area');
      await expect(area).toBeVisible();
      await expect(page.getByRole('button', { name: /fullscreen/i }).first()).toBeVisible();

      const layout = await area.evaluate((element) => {
        const nested = Array.from(element.querySelectorAll<HTMLElement>('*')).filter((child) => {
          const { overflowY } = getComputedStyle(child);
          return (overflowY === 'auto' || overflowY === 'scroll') && child.scrollHeight > child.clientHeight + 1;
        });
        const viewer = element.querySelector('[aria-label^="Open "]')?.parentElement;
        const thumbnails = element.querySelector<HTMLElement>('[data-testid="extras-thumbnails"]');
        const docs = element.querySelector<HTMLElement>('#extras-docs-container');
        return {
          areaHeight: element.clientHeight,
          viewerHeight: viewer?.getBoundingClientRect().height ?? 0,
          nestedScrollers: nested.length,
          thumbnailsClipped: thumbnails ? thumbnails.scrollHeight > thumbnails.clientHeight + 1 : false,
          docsClipped: docs ? docs.scrollHeight > docs.clientHeight + 1 : false,
        };
      });

      expect(layout.nestedScrollers, 'no scroll box inside the extras panel').toBe(0);
      expect(layout.viewerHeight).toBeGreaterThanOrEqual(layout.areaHeight / 2);
      expect(layout.thumbnailsClipped, 'whole thumbnails show').toBe(false);
      expect(layout.docsClipped, 'every document shows').toBe(false);
    });
  }
}
