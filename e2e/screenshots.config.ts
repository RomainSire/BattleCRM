import { defineConfig, devices } from '@playwright/test';

/**
 * The screenshots of the landing page (spec site §5), taken on demand, never in CI: `pnpm screenshots`
 * against the e2e stack, already up. One Chromium, one account per language.
 */
export default defineConfig({
  testDir: 'screenshots',
  testMatch: 'capture.spec.ts',
  // Seeding an account takes a few hundred requests.
  timeout: 10 * 60_000,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:8080',
  },
});
