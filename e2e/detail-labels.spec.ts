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
    test('the play actions read Play in GBBox and External launch, with the emulator name', async ({ page }) => {
      const detail = await openCommando(page, theme);
      const external = detail.getByRole('button', { name: /^External launch/i }).filter({ visible: true });
      const embedded = detail.getByRole('button', { name: /^Play in GBBox/i }).filter({ visible: true });
      await expect(external).toHaveCount(1);
      await expect(embedded).toHaveCount(1);
      await expect(external).toContainText(/VICE/i);
    });

    test('no filler text or duplicated tags remain', async ({ page }) => {
      const detail = await openCommando(page, theme);
      const playButtons = detail.getByRole('button', { name: /^(External launch|Play in GBBox)/i }).filter({ visible: true });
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
      const playButtons = detail.getByRole('button', { name: /^(External launch|Play in GBBox)/i });
      expect(await textOf(playButtons)).not.toMatch(EMOJI);
    });

    test('the selected tab has the highest contrast of its tabs', async ({ page }) => {
      const detail = await openCommando(page, theme);
      for (const tabs of [topBar(detail).getByRole('tab'), detail.getByRole('tablist', { name: /details/i }).getByRole('tab')]) {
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
