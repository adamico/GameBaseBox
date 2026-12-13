import { test, expect, type Page } from '@playwright/test';
import { waitForAppReady } from './test-helpers';

const splash = (page: Page) => page.locator('.app-launch-splash');

async function seedSettings(page: Page, settings: Record<string, unknown>) {
  await page.addInitScript((values) => {
    window.localStorage.setItem('gb64_settings', JSON.stringify(values));
  }, settings);
}

// Records whether the Launch splash was ever put on screen, however briefly.
async function recordSplashAppearances(page: Page) {
  await page.addInitScript(() => {
    const flag = '__launchSplashSeen';
    (window as unknown as Record<string, boolean>)[flag] = false;
    new MutationObserver(() => {
      if (document.querySelector('.app-launch-splash')) {
        (window as unknown as Record<string, boolean>)[flag] = true;
      }
    }).observe(document, { childList: true, subtree: true });
  });
}

const splashWasSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as Record<string, boolean>).__launchSplashSeen);

test('with the setting on, the Launch splash ends soon after the app is ready', async ({ page }) => {
  await seedSettings(page, { showLaunchSplash: true });
  await page.goto('/');

  await expect(splash(page)).toBeVisible();
  const shownAt = Date.now();
  await expect(splash(page)).toBeHidden({ timeout: 4_000 });
  expect(Date.now() - shownAt).toBeLessThan(3_000);
  await expect(page.getByTestId('library-header')).toBeVisible();
});

test('a key press dismisses the Launch splash immediately', async ({ page }) => {
  // Freeze timers so only the key press can end the splash.
  await page.clock.install();
  await seedSettings(page, { showLaunchSplash: true });
  await page.goto('/');

  await expect(splash(page)).toBeVisible();
  await page.keyboard.press('x');
  await expect(splash(page)).toBeHidden({ timeout: 500 });
  await expect(page.getByTestId('library-header')).toBeVisible();
});

test('a click dismisses the Launch splash immediately', async ({ page }) => {
  await page.clock.install();
  await seedSettings(page, { showLaunchSplash: true });
  await page.goto('/');

  await expect(splash(page)).toBeVisible();
  await page.mouse.click(400, 300);
  await expect(splash(page)).toBeHidden({ timeout: 500 });
});

test('with the setting off by default, no Launch splash appears in Windowed mode', async ({ page }) => {
  await recordSplashAppearances(page);
  await page.goto('/');
  await waitForAppReady(page);

  await expect(page.getByTestId('library-header')).toBeVisible();
  expect(await splashWasSeen(page)).toBe(false);
});

test('BigBox mode shows the Launch splash by default', async ({ page }) => {
  await seedSettings(page, { isFullscreen: true });
  await page.goto('/');

  await expect(splash(page)).toBeVisible();
  await waitForAppReady(page);
});

test('the setting can be switched on in Settings and takes effect on the next launch', async ({ page }) => {
  await page.goto('/');
  await waitForAppReady(page);

  await page.getByTestId('library-header').getByRole('button', { name: 'Settings' }).click();
  const toggle = page.getByRole('switch', { name: 'Show splash screen on launch' });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await expect(splash(page)).toBeVisible();
  await waitForAppReady(page);
});
