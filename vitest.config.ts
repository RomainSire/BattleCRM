import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';

/** Switches the operating system's colour scheme seen by the page, as a user would. */
const emulateColorScheme: BrowserCommand<['light' | 'dark']> = async (context, scheme) => {
  if (context.provider.name !== 'playwright')
    throw new Error('emulateColorScheme needs Playwright');
  await context.page.emulateMedia({ colorScheme: scheme });
};

/** Switches the operating system's “reduce motion” preference seen by the page (ST-69). */
const emulateReducedMotion: BrowserCommand<['reduce' | 'no-preference']> = async (
  context,
  reducedMotion,
) => {
  if (context.provider.name !== 'playwright')
    throw new Error('emulateReducedMotion needs Playwright');
  await context.page.emulateMedia({ reducedMotion });
};

/**
 * Moves the pointer to the top left corner, where no control lies: a hover left by a previous gesture,
 * or by the previous test, would start a colour transition at any time.
 */
const parkPointer: BrowserCommand = async (context) => {
  if (context.provider.name !== 'playwright') throw new Error('parkPointer needs Playwright');
  await context.page.mouse.move(0, 0);
};

export default defineConfig({
  test: {
    passWithNoTests: true,
    projects: [
      {
        test: {
          name: 'domain',
          root: 'packages/domain',
          environment: 'node',
        },
      },
      {
        // The Battle island of the landing: its model, the Win rule of packages/domain behind it.
        test: {
          name: 'site',
          root: 'apps/site',
          environment: 'node',
        },
      },
      {
        // The fictitious data the screenshots of the landing page are taken with (e2e/screenshots).
        test: {
          name: 'screenshots',
          root: 'e2e',
          include: ['screenshots/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'api',
          root: 'apps/api',
          environment: 'node',
          // Time-zone cases are written explicitly; the process itself always runs in UTC.
          env: { TZ: 'UTC' },
          // A real database and passwords hashed with scrypt, slow on purpose and slower on a busy CI
          // runner: the timeout only catches a test that hangs, never one that takes a few seconds.
          testTimeout: 30_000,
          hookTimeout: 30_000,
          globalSetup: ['test/global-setup.ts'],
          setupFiles: ['test/setup.ts'],
        },
      },
      {
        // The SPA's own Vite config (React, Tailwind): axe measures the real styles.
        extends: 'apps/web/vite.config.ts',
        test: {
          name: 'web',
          root: 'apps/web',
          setupFiles: ['test/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            commands: { emulateColorScheme, emulateReducedMotion, parkPointer },
          },
        },
      },
      {
        // React and Tailwind, as WXT builds the sidebar; never `WxtVitest()`, broken in browser mode.
        extends: 'apps/extension/vite.config.ts',
        test: {
          name: 'extension',
          root: 'apps/extension',
          setupFiles: ['test/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              // The sidebar, against a fake background at the level of `send()`, and the background itself.
              {
                browser: 'chromium',
                include: ['src/sidebar/**/*.test.{ts,tsx}', 'src/background/**/*.test.ts'],
              },
              // What the content scripts read on LinkedIn, in the browser they run in (spec extension §10).
              { browser: 'firefox', include: ['src/linkedin/**/*.test.ts'] },
            ],
            commands: { emulateColorScheme, parkPointer },
          },
        },
      },
    ],
  },
});
