import { defineConfig, devices } from '@playwright/test';

// PLAYWRIGHT_PORT lets several checkouts run end-to-end tests at once without
// reusing each other's dev server.
const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Several checkouts may run tests at once; keep each run light.
  workers: process.env.CI ? 1 : Number(process.env.PLAYWRIGHT_WORKERS ?? 2),
  reporter: 'html',
  
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      // On CI use the Google Chrome preinstalled on GitHub's Ubuntu runners instead
      // of downloading Playwright's Chromium (and its apt dependencies) every run.
      use: { ...devices['Desktop Chrome'], ...(process.env.CI ? { channel: 'chrome' } : {}) },
    },
  ],

  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
