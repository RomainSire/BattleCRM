/**
 * The screenshots of the landing page (spec site §5): seven screens of the app, in French and English,
 * light and dark, written as WebP to `apps/site/public/screenshots/<screen>.<locale>.<theme>.webp`.
 * `pnpm screenshots`, against the e2e stack already up (see the README).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { expect, test, type Browser, type Page } from '@playwright/test';
import { z } from 'zod';

import { forgetRateLimits, signUp } from '../tests/support/fixtures.ts';
import { sceneOf, type Locale, type Scene } from './scene.ts';
import { seedScene, type Seeded } from './seed.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const OUTPUT = join(ROOT, 'apps/site/public/screenshots');
const EXTENSION_BUILD = join(ROOT, 'apps/extension/.output/firefox-mv3');

const THEMES = ['light', 'dark'] as const;
/** The User the screens show signed in: a fresh e2e stack, so each address is free. */
const ACCOUNTS: Record<Locale, string> = {
  fr: 'claire.dubois@example.com',
  en: 'alex.morgan@example.com',
};
const BROWSER_LOCALES: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US' };
/** Wide enough for the kanban and a panel beside the Battles; small enough for the web. */
const VIEWPORT = { width: 1440, height: 900 };
/** The sidebar of the extension, as Firefox shows it beside a page. */
const SIDEBAR = { width: 380, height: 860 };
/** WebP quality: text stays sharp, a screen weighs tens of kilobytes. */
const QUALITY = 0.8;

/** The screens of the app, by the name of their file, and where each one is. */
const SCREENS: { screen: string; path: (seeded: Seeded) => string }[] = [
  { screen: 'today', path: () => '/today' },
  { screen: 'funnel', path: () => '/funnel' },
  {
    screen: 'battle',
    path: ({ stageIds }) => `/battles?stage=${stageIds.outreach}&panel=progress`,
  },
  { screen: 'champion-history', path: () => '/battles?view=history' },
  { screen: 'circle', path: () => '/circle' },
  { screen: 'indicators', path: () => '/insights' },
];

test.describe.configure({ mode: 'serial' });

for (const locale of ['fr', 'en'] as const) {
  test(`the screens of the app in ${locale}`, async ({ browser }) => {
    const scene = sceneOf(locale);
    const context = await browser.newContext({
      locale: BROWSER_LOCALES[locale],
      timezoneId: 'Europe/Paris',
      viewport: VIEWPORT,
    });
    const page = await context.newPage();
    await forgetRateLimits();
    const account = await signUp(page.request, locale, ACCOUNTS[locale]);
    const seeded = await seedScene(page.request, account.email, scene);

    for (const theme of THEMES) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      for (const { screen, path } of SCREENS) {
        await page.goto(path(seeded));
        await settle(page);
        await save(browser, await page.screenshot(), `${screen}.${locale}.${theme}`);
      }
    }
    await context.close();
  });
}

test('the sidebar of the extension, alone', async ({ browser }) => {
  // The extension as it ships, its background replaced by fixed answers: no LinkedIn, no account.
  execFileSync('pnpm', ['--filter', '@battlecrm/extension', 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  for (const locale of ['fr', 'en'] as const) {
    const context = await browser.newContext({
      locale: BROWSER_LOCALES[locale],
      viewport: SIDEBAR,
    });
    await context.route('http://extension.invalid/**', (route) =>
      route.fulfill({ path: join(EXTENSION_BUILD, new URL(route.request().url()).pathname) }),
    );
    const { profile } = sceneOf(locale);
    await context.addInitScript(fakeBrowser, {
      answers: answersOf(sceneOf(locale)),
      // The address of the profile, as LinkedIn writes it: what the form shows.
      url: `https://www.linkedin.com/in/${profile.name
        .normalize('NFD')
        .replace(/[^A-Za-z ]/g, '')
        .toLowerCase()
        .replaceAll(' ', '-')}/`,
    });
    const page = await context.newPage();
    for (const theme of THEMES) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto('http://extension.invalid/sidepanel.html');
      // The form, filled with what was read on the profile.
      await expect(page.getByRole('textbox').first()).toHaveValue(profile.name);
      await settle(page);
      await save(
        browser,
        await page.screenshot({ fullPage: true }),
        `extension.${locale}.${theme}`,
      );
    }
    await context.close();
  }
});

/** What the fake background answers, by the type of the message. */
type Answers = Record<string, unknown>;

/** The profile of the scene read on LinkedIn, not a Contact yet: the form to add it, filled. */
function answersOf(scene: Scene): Answers {
  const { profile } = scene;
  const organizations = [
    ...new Map(
      scene.battles
        .flatMap(({ contacts }) => contacts)
        .map(({ organization }) => [organization.name, organization]),
    ).values(),
  ];
  return {
    session: { status: 'signedIn', email: ACCOUNTS[scene.locale] },
    presence: { status: 'notContact' },
    lookup: {
      status: 'notContact',
      reading: {
        name: profile.name,
        jobTitle: profile.jobTitle,
        organizationName: profile.organization.name,
        email: null,
        phone: null,
      },
      sameName: [],
      organizations: organizations.map((organization, index) => ({
        id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        ...organization,
      })),
      stages: [],
    },
  };
}

/** The `browser` of a WebExtension, as much as the sidebar uses, on a LinkedIn profile. */
function fakeBrowser({ answers, url }: { answers: Answers; url: string }) {
  const listeners = { addListener: () => undefined, removeListener: () => undefined };
  Object.assign(window, {
    browser: {
      runtime: {
        id: 'battlecrm',
        sendMessage: async (message: { type: string }) => answers[message.type] ?? null,
      },
      tabs: {
        query: async () => [{ id: 1, windowId: 1, active: true, url }],
        onActivated: listeners,
        onUpdated: listeners,
      },
    },
  });
}

/** Once the screen shows its data, its pointer away, its animations over and its fonts loaded. */
async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

/** Writes a PNG screenshot as WebP, encoded by Chromium itself: no image library to install. */
async function save(browser: Browser, png: Buffer, name: string) {
  const encoder = await browser.newPage();
  const dataUrl = await encoder.evaluate(
    async ({ base64, quality }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d')?.drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', quality);
    },
    { base64: png.toString('base64'), quality: QUALITY },
  );
  await encoder.close();
  const webp = z
    .string()
    .startsWith('data:image/webp;base64,')
    .parse(dataUrl)
    .slice('data:image/webp;base64,'.length);
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(join(OUTPUT, `${name}.webp`), Buffer.from(webp, 'base64'));
}
