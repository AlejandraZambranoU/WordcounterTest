import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration - wordcounter.net test suite.
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  // Tests run one at a time (a single browser) to keep CPU/memory usage low.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // The site is a live public page: one retry absorbs network hiccups.
  // A test that only passes on retry is reported as "flaky".
  retries: process.env.CI ? 2 : 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    // Mandatory summary: executed / passed / failed + error description
    ['./reporters/summary-reporter.ts', { outputDir: 'summary-report' }],
  ],

  use: {
    baseURL: 'https://wordcounter.net',
    headless: true, // use `npm run test:headed` to watch the browser
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Video recording slows the parallel run noticeably; enable it with VIDEO=on
    video: process.env.VIDEO === 'on' ? 'retain-on-failure' : 'off',
    // Slow every action down when requested, e.g. SLOWMO=500
    launchOptions: { slowMo: Number(process.env.SLOWMO ?? 0) },
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
