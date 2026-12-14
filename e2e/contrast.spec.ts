import { expect, test } from '@playwright/test';
import { expectAAContrast, measureContrast, THEME_IDS, useTheme } from './contrast-harness';
import { CONTRAST_SCREENS } from './contrast-screens';
import { seedImportedAtari800Settings } from './test-helpers';

// Rendered contrast (ADR 0002): every screen in CONTRAST_SCREENS, in every Theme.
for (const themeId of THEME_IDS) {
  for (const screen of CONTRAST_SCREENS) {
    test(`${screen.name} meets WCAG AA in ${themeId}`, async ({ page }) => {
      test.setTimeout(120_000);
      await seedImportedAtari800Settings(page);
      await useTheme(page, themeId);
      await screen.open(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', themeId);

      for (const target of screen.targets) {
        if (target.themes && !target.themes.includes(themeId)) continue;
        await expect.soft(async () => {
          const element = target.locate(page);
          await expect(element, `${target.name} is on screen`).toBeVisible();
          await expectAAContrast(element, target.kind, target.name);
        }).toPass({ timeout: 5_000 });
      }
    });
  }
}

test.describe('the contrast harness', () => {
  async function drawSample(page: import('@playwright/test').Page, html: string) {
    await page.setContent(`<body style="margin:0;background:#000">${html}</body>`);
    return page.locator('#sample');
  }

  test('measures the drawn text and background colours', async ({ page }) => {
    // WebAIM reference: #777777 on white is 4.48:1, just below AA.
    const sample = await drawSample(page, '<p id="sample" style="background:#fff;color:#777;padding:8px">Sample</p>');
    const measurement = await measureContrast(sample);
    expect(measurement.ratio).toBeCloseTo(4.48, 2);
    expect(measurement.background).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  test('rates text drawn with opacity by the colour it actually draws', async ({ page }) => {
    // White at 50% over black draws mid grey: 5.28:1, not white's 21:1.
    const sample = await drawSample(page, '<div style="opacity:.5"><p id="sample" style="color:#fff;padding:8px">Sample</p></div>');
    expect((await measureContrast(sample)).ratio).toBeCloseTo(5.28, 1);
  });

  test('judges text over a gradient near its worst spot', async ({ page }) => {
    const sample = await drawSample(
      page,
      '<p id="sample" style="display:inline-block;color:#fff;background:linear-gradient(90deg,#000,#fff)">Sample text</p>',
    );
    expect((await measureContrast(sample)).ratio).toBeLessThan(1.5);
  });

  test('measures the placeholder of an empty field', async ({ page }) => {
    const sample = await drawSample(
      page,
      '<style>#sample::placeholder{color:#777}</style><input id="sample" placeholder="Search" style="background:#fff;color:#000;border:0">',
    );
    expect((await measureContrast(sample)).ratio).toBeCloseTo(4.48, 2);
  });

  test('fails below AA', async ({ page }) => {
    const sample = await drawSample(page, '<p id="sample" style="background:#131313;color:#7074c1;padding:8px">Sample</p>');
    await expect(expectAAContrast(sample)).rejects.toThrow(/needs 4.5:1/);
    await expectAAContrast(sample, 'non-text');
  });
});
