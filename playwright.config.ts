import { defineConfig, devices } from '@playwright/test';

// Smoke tests in a real browser (ADR 0007, docs/specs/2026-05-loading-and-smoke-tests.md).
// Against the built dist/ through `vite preview`, or against BASE_URL (for example the live site).
// Locally the installed Chrome (no browser download); on CI Playwright's own Chromium.
const browser = process.env.CI ? {} : { channel: 'chrome' as const };
const PORT = 4173;
const remote = process.env.BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  // Against the live site the dashboard data comes over the network; openDashboard waits up to 30 s for it,
  // so a test needs more than the default 30 s in all.
  timeout: remote ? 60_000 : 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: remote ?? `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...browser, viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], ...browser, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: remote
    ? undefined
    : {
        command: `npx vite preview --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
