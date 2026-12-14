import { test, expect, type Page } from '@playwright/test';
import { seedImportedAtari800Settings, waitForAppReady } from './test-helpers';

function headerControls(page: Page) {
  const header = page.getByTestId('library-header');
  return [
    header.getByLabel('Active platform'),
    header.getByPlaceholder('QUICK SEARCH'),
    header.getByRole('button', { name: 'Grid', exact: true }),
    header.getByRole('button', { name: 'List', exact: true }),
    header.getByRole('button', { name: 'Random Game' }),
    header.getByRole('button', { name: 'Settings' }),
    header.getByRole('button', { name: 'Exit Application' }),
  ];
}

async function openLibrary(page: Page, themeId?: string) {
  await seedImportedAtari800Settings(page);
  if (themeId) {
    await page.addInitScript((id) => {
      const settings = JSON.parse(localStorage.getItem('gb64_settings')!);
      settings.themeId = id;
      localStorage.setItem('gb64_settings', JSON.stringify(settings));
    }, themeId);
  }
  await page.goto('/');
  await waitForAppReady(page);
}

for (const width of [1440, 1920]) {
  test(`header controls share one height at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openLibrary(page);

    const heights: number[] = [];
    for (const control of headerControls(page)) {
      await expect(control).toBeVisible();
      const box = await control.boundingBox();
      heights.push(Math.round(box!.height));
    }
    expect(new Set(heights).size, `heights: ${heights.join(', ')}`).toBe(1);
  });
}

for (const themeId of ['arcade-void', 'cyberpunk-crt', 'c64-edition']) {
  test(`the ${themeId} header keeps every control on the logo's row at common widths`, async ({ page }) => {
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 1280) await openLibrary(page, themeId);
    const header = page.getByTestId('library-header');
    const logo = await header.getByRole('heading', { name: 'GBBox' }).boundingBox();
    const exit = await header.getByRole('button', { name: 'Exit Application' }).boundingBox();
    // The exit button is the last control: it shares a row with the logo when their boxes overlap vertically.
    expect(exit!.y, `width ${width}`).toBeLessThan(logo!.y + logo!.height);
    expect(exit!.y + exit!.height, `width ${width}`).toBeGreaterThan(logo!.y);
  }
  });
}

test('Grid/List reports which view is active and switches the view', async ({ page }) => {
  await openLibrary(page);
  const header = page.getByTestId('library-header');
  const grid = header.getByRole('button', { name: 'Grid', exact: true });
  const list = header.getByRole('button', { name: 'List', exact: true });

  await expect(grid).toHaveAttribute('aria-pressed', 'true');
  await expect(list).toHaveAttribute('aria-pressed', 'false');

  await list.click();
  await expect(list).toHaveAttribute('aria-pressed', 'true');
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('columnheader', { name: 'Title' })).toBeVisible();

  await grid.click();
  await expect(grid).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('columnheader', { name: 'Title' })).toBeHidden();
});

test('the V shortcut is in the Grid and List tooltips, not beside the toggle', async ({ page }) => {
  await openLibrary(page);
  const header = page.getByTestId('library-header');
  await expect(header.locator('kbd')).toHaveCount(0);

  for (const name of ['Grid', 'List']) {
    await header.getByRole('button', { name, exact: true }).hover();
    await expect(page.getByRole('tooltip')).toHaveText(`${name} (V)`, { timeout: 300 });
  }
});

for (const themeId of ['arcade-void', 'cyberpunk-crt', 'c64-edition']) {
  test(`in ${themeId} the active view stands out from a hovered inactive one`, async ({ page }) => {
    await openLibrary(page, themeId);
    const header = page.getByTestId('library-header');
    const grid = header.getByRole('button', { name: 'Grid', exact: true });
    const list = header.getByRole('button', { name: 'List', exact: true });
    const background = (button: typeof grid) =>
      button.evaluate((element) => getComputedStyle(element).backgroundColor);
    // Compare settled colours, not a frame in the middle of the hover transition.
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });

    await list.hover();
    expect(await background(grid)).not.toBe(await background(list));
  });
}

for (const name of ['Settings', 'Exit Application', 'Random Game']) {
  test(`the ${name} tooltip appears quickly on hover and on keyboard focus`, async ({ page }) => {
    await openLibrary(page);
    const button = page.getByTestId('library-header').getByRole('button', { name, exact: true });

    await button.hover();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toBeVisible({ timeout: 300 });
    await expect(tooltip).toContainText(name);
    await expect(button).toHaveAccessibleDescription(await tooltip.innerText());

    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();

    await page.getByTestId('library-header').getByPlaceholder('QUICK SEARCH').focus();
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await expect(page.getByRole('tooltip')).toBeVisible({ timeout: 300 });
  });
}

test('the header has no emoji or text-character icons and no game-count box', async ({ page }) => {
  await openLibrary(page);
  const header = page.getByTestId('library-header');
  const text = await header.innerText();
  expect(text).not.toMatch(/[⌀-⏿☀-➿\u{1F300}-\u{1FAFF}]/u);
  // The Result count belongs to the filter bar; there's no separate count box by the platform picker.
  await expect(header.getByText(/\d[\d,]* Games/i)).toHaveCount(1);
  await expect(header.getByTestId('filter-bar').getByText(/\d[\d,]* Games/i)).toHaveCount(1);
});

test('switching Theme restyles the header without a reload', async ({ page }) => {
  await openLibrary(page);
  const header = page.getByTestId('library-header');
  const headerBorderWidth = () => header.evaluate((element) => getComputedStyle(element).borderBottomWidth);
  expect(await headerBorderWidth()).toBe('1px');

  await header.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Cyberpunk CRT' }).click();
  await page.getByRole('button', { name: /Back to Library/ }).click();
  await expect(header).toBeVisible();

  await expect.poll(headerBorderWidth).toBe('2px');
});
