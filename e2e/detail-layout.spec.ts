import { test, expect, type Locator, type Page } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

// Issue #17: the Detail page is a responsive grid (top bar, content, Hint bar).
// The Hint bar is always fully visible, long content scrolls inside its panel,
// and the Information tab gives the notes most of the height.

const themes = ['arcade-void', 'cyberpunk-crt', 'c64-edition'] as const;
const viewports = [
  { width: 1604, height: 828 },
  { width: 1280, height: 720 },
];

type Theme = (typeof themes)[number];

async function openCommando(page: Page, theme: Theme, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.addInitScript((themeId) => {
    window.localStorage.setItem('gb64_settings', JSON.stringify({ themeId }));
  }, theme);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByText('Commando').first().click();
  const detail = page.getByTestId('detail-view');
  await expect(detail).toBeVisible();
  return detail;
}

async function openInformationTab(page: Page) {
  await page.getByRole('button', { name: /notes|\[F3\] information|^info/i }).last().click();
}

async function box(locator: Locator) {
  const result = await locator.boundingBox();
  expect(result).not.toBeNull();
  return result!;
}

/** The nearest ancestor (or the element itself) that scrolls vertically. */
function scrollerOf(locator: Locator) {
  return locator.locator(
    'xpath=ancestor-or-self::*[contains(@class,"overflow-y-auto") or contains(@class,"overflow-auto")][1]',
  );
}

for (const theme of themes) {
  for (const viewport of viewports) {
    const size = `${viewport.width}x${viewport.height}`;

    test(`${theme} ${size}: the Hint bar is fully inside the viewport and clear of the content`, async ({ page }) => {
      const detail = await openCommando(page, theme, viewport);
      const hintBar = detail.getByTestId('bigbox-footer');
      await expect(hintBar).toBeVisible();
      await expect(page.getByTestId('bigbox-footer')).toHaveCount(1);

      const hint = await box(hintBar);
      expect(hint.y).toBeGreaterThanOrEqual(0);
      expect(hint.x).toBeGreaterThanOrEqual(0);
      expect(hint.y + hint.height).toBeLessThanOrEqual(viewport.height);
      expect(hint.x + hint.width).toBeLessThanOrEqual(viewport.width);

      // The content row ends where the Hint bar starts: nothing sits underneath it.
      const content = await box(detail.getByTestId('detail-content'));
      expect(content.y + content.height).toBeLessThanOrEqual(hint.y + 1);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight))
        .toBeLessThanOrEqual(0);
    });

    test(`${theme} ${size}: long file lists and notes scroll inside their panel`, async ({ page }) => {
      const detail = await openCommando(page, theme, viewport);
      const content = await box(detail.getByTestId('detail-content'));

      for (const panel of ['files', 'notes'] as const) {
        if (panel === 'notes') await openInformationTab(page);
        const text = panel === 'files'
          ? detail.locator('#sidebar-files-container').getByText('NTSC Fix').first()
          : detail.getByText(/Super Joe is dropped behind enemy lines/);
        await expect(text).toBeVisible();

        const scroller = scrollerOf(text);
        const panelBox = await box(scroller);
        expect(panelBox.height).toBeGreaterThan(40);
        // The panel itself lies inside the content row, so the page clips nothing.
        expect(panelBox.y).toBeGreaterThanOrEqual(content.y - 1);
        expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(content.y + content.height + 1);

        const fullyScrollable = await scroller.evaluate((el) => {
          const before = el.scrollTop;
          el.scrollTop = el.scrollHeight;
          const reachesEnd = Math.abs(el.scrollTop + el.clientHeight - el.scrollHeight) <= 1;
          el.scrollTop = before;
          return reachesEnd;
        });
        expect(fullyScrollable).toBe(true);
      }
    });

    test(`${theme} ${size}: on the Information tab the notes are taller than the stats line`, async ({ page }) => {
      const detail = await openCommando(page, theme, viewport);
      await openInformationTab(page);
      const notes = detail.getByTestId('detail-info-notes');
      await expect(notes).toBeVisible();
      const notesBox = await box(notes);

      const stats = detail.getByTestId('detail-info-stats');
      const statsHeight = (await stats.count()) > 0 ? (await box(stats)).height : 0;
      expect(notesBox.height).toBeGreaterThan(statsHeight);
      expect(notesBox.height).toBeGreaterThan(40);
    });
  }
}

test('Cyberpunk CRT shows the shared Hint bar and no second footer', async ({ page }) => {
  const detail = await openCommando(page, 'cyberpunk-crt', { width: 1604, height: 828 });
  await expect(detail.getByTestId('bigbox-footer')).toBeVisible();
  await expect(page.locator('footer')).toHaveCount(1);
});
