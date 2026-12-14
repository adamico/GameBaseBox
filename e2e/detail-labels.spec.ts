import { test, expect, type Locator, type Page } from '@playwright/test';
import { measureContrast, THEME_IDS, useTheme as startInTheme, type ThemeId } from './contrast-harness';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

// Issue #18: the Detail page's top bar and labels are readable and honest.
// Play actions follow the Glossary, filler and duplicated tags are gone, no
// emoji remain, and the selected tab is the most visible one.

const EMOJI = /\p{Extended_Pictographic}/u;

async function openCommando(page: Page, theme: ThemeId) {
  await seedImportedAtari800Settings(page);
  await startInTheme(page, theme);
  await page.goto('/');
  await waitForAppReady(page);
  await page.getByText('Commando').first().click();
  const detail = page.getByTestId('detail-view');
  await expect(detail).toBeVisible();
  return detail;
}

const topBar = (detail: Locator) => detail.getByTestId('detail-top-bar');

async function textOf(locator: Locator) {
  return (await locator.allTextContents()).join(' ');
}

for (const theme of THEME_IDS) {
  test.describe(theme, () => {
    test('the play actions read Play in GBBox and Launch with the emulator', async ({ page }) => {
      const detail = await openCommando(page, theme);
      const external = detail.getByRole('button', { name: /^Launch with VICE$/i }).filter({ visible: true });
      const embedded = detail.getByRole('button', { name: /^Play in GBBox/i }).filter({ visible: true });
      await expect(external).toHaveCount(1);
      await expect(embedded).toHaveCount(1);
    });

    test('no filler text or duplicated tags remain', async ({ page }) => {
      const detail = await openCommando(page, theme);
      const playButtons = detail.getByRole('button', { name: /^(Launch with|External launch|Play in GBBox)/i }).filter({ visible: true });
      const playText = await textOf(playButtons);
      expect(playText).not.toMatch(/\bC64\b/i);
      expect(playText).not.toMatch(/embedded|instant/i);

      // The file rows repeated the size ("202 Blocks") that the stats already show.
      await expect(detail.getByRole('button', { name: /\d+ blocks/i })).toHaveCount(0);
      const visibleText = await detail.innerText();
      expect(visibleText).not.toMatch(/\bACT\b/);
      expect(visibleText).not.toMatch(/Play Embedded|Launch Emulator|BOOT_GAME|IMPLANTED_LAUNCH|SYSTEM ARCHIVE MEMO|SYSTEM_READY_FOR_BOOT|CLASS-A/i);
    });

    test('no emoji remain in the top bar or the play buttons', async ({ page }) => {
      const detail = await openCommando(page, theme);
      expect(await textOf(topBar(detail))).not.toMatch(EMOJI);
      const playButtons = detail.getByRole('button', { name: /^(Launch with|External launch|Play in GBBox)/i });
      expect(await textOf(playButtons)).not.toMatch(EMOJI);
    });

    test('the selected tab has the highest contrast of its tabs', async ({ page }) => {
      const detail = await openCommando(page, theme);
      // The top bar has no tabs any more (Extras & documents is a tile in the media strip).
      await expect(topBar(detail).getByRole('tab')).toHaveCount(0);
      for (const tabs of [detail.getByRole('tablist', { name: /details/i }).getByRole('tab')]) {
        await expect(tabs.first()).toBeVisible();
        const count = await tabs.count();
        expect(count).toBeGreaterThan(1);
        let selected = 0;
        let bestOther = 0;
        for (let index = 0; index < count; index++) {
          const tab = tabs.nth(index);
          const { ratio } = await measureContrast(tab.locator('[data-tab-label]'));
          if ((await tab.getAttribute('aria-selected')) === 'true') selected = ratio;
          else bestOther = Math.max(bestOther, ratio);
        }
        expect(selected, 'the selected tab is measured').toBeGreaterThan(0);
        expect(selected).toBeGreaterThan(bestOther);
      }
    });
  });
}

for (const theme of THEME_IDS) {
  test(`${theme}: Emulation settings looks like the other top bar buttons`, async ({ page }) => {
    const detail = await openCommando(page, theme);
    const library = topBar(detail).getByRole('button', { name: /Library/i });
    const emulation = topBar(detail).getByRole('button', { name: 'Emulation settings' });
    const look = (button: Locator) =>
      button.evaluate((element) => {
        const style = getComputedStyle(element);
        return { height: element.getBoundingClientRect().height, transform: style.textTransform, spacing: style.letterSpacing, border: style.borderTopWidth };
      });
    expect(await look(emulation)).toEqual(await look(library));
    await expect(emulation.locator('svg')).toHaveCount(1);
  });
}

test('C64 Edition: the columns keep their width whichever sidebar tab is open', async ({ page }) => {
  await page.setViewportSize({ width: 1604, height: 828 });
  const detail = await openCommando(page, 'c64-edition');
  const tabs = detail.getByRole('tablist', { name: /details/i });
  const widths: number[] = [];
  for (const key of ['F1', 'F3', 'F5']) {
    await tabs.getByRole('tab', { name: new RegExp(key) }).click();
    await expect(tabs.getByRole('tab', { name: new RegExp(key) })).toHaveAttribute('aria-selected', 'true');
    widths.push(Math.round((await tabs.boundingBox())!.width));
  }
  expect(new Set(widths).size, `tab bar widths: ${widths.join(', ')}`).toBe(1);
});

test('C64 Edition: the F-key labels on the sidebar tabs switch tabs', async ({ page }) => {
  const detail = await openCommando(page, 'c64-edition');
  const tabs = detail.getByRole('tablist', { name: /details/i });
  await expect(tabs.getByRole('tab', { name: /F3/ })).toBeVisible();
  await page.keyboard.press('F3');
  await expect(tabs.getByRole('tab', { name: /F3/ })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('F5');
  await expect(tabs.getByRole('tab', { name: /F5/ })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('F1');
  await expect(tabs.getByRole('tab', { name: /F1/ })).toHaveAttribute('aria-selected', 'true');
});

test('only C64 Edition shows F-key labels, since only it handles those keys', async ({ page }) => {
  for (const theme of ['arcade-void', 'cyberpunk-crt'] as const) {
    const detail = await openCommando(page, theme);
    expect(await detail.innerText()).not.toMatch(/\[F\d+\]/);
  }
});
