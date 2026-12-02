import { expect, test, type Page } from '@playwright/test';

import { expectNoAxeViolations } from './support/fixtures.ts';

/**
 * The landing page, on its own host (spec landing §8). The edge sends every host to nginx, which picks
 * the landing's server by name; Chromium and Firefox resolve *.localhost to this machine.
 */
const SITE = process.env['E2E_SITE_URL'] ?? 'http://site.localhost:8080';

const PAGES = [
  {
    path: '/',
    lang: 'fr',
    heading: 'BattleCRM',
    signIn: 'Se connecter',
    closed: "Inscriptions fermées pour l'instant",
    other: { name: 'English', path: '/en/' },
  },
  {
    path: '/en/',
    lang: 'en',
    heading: 'BattleCRM',
    signIn: 'Sign in',
    closed: 'Sign-ups closed for now',
    other: { name: 'Français', path: '/' },
  },
  {
    path: '/mentions-legales',
    lang: 'fr',
    heading: 'Mentions légales',
    signIn: 'Se connecter',
    closed: "Inscriptions fermées pour l'instant",
    other: { name: 'English', path: '/en/legal-notice' },
  },
  {
    path: '/en/legal-notice',
    lang: 'en',
    heading: 'Legal notice',
    signIn: 'Sign in',
    closed: 'Sign-ups closed for now',
    other: { name: 'Français', path: '/mentions-legales' },
  },
] as const;

/** Opens `path` on the landing, recording CSP violations and every request that leaves its host. */
async function open(page: Page, path: string) {
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== SITE) elsewhere.push(request.url());
  });
  const response = await page.goto(SITE + path);
  return { response, elsewhere };
}

for (const landing of PAGES) {
  test(`${landing.path} answers in its language, with no third-party resource`, async ({
    page,
  }) => {
    const { response, elsewhere } = await open(page, landing.path);

    // Served as it is, never through a redirect (spec landing §6).
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()).toBeNull();
    const headers = response?.headers() ?? {};
    expect(headers['cache-control']).toBe('no-cache');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['strict-transport-security']).toContain('max-age=');

    await expect(page.locator('html')).toHaveAttribute('lang', landing.lang);
    await expect(page.getByRole('heading', { level: 1, name: landing.heading })).toBeVisible();
    // The header leads to the app, and says sign-ups are closed (spec landing §1).
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: landing.signIn })).toHaveAttribute(
      'href',
      'https://app.battlecrm.romainsire.com',
    );
    await expect(header.getByText(landing.closed)).toBeVisible();

    // Both languages of the page are announced, and the switcher leads to the other one.
    await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    const footer = page.getByRole('contentinfo');
    await expect(
      footer.getByRole('link', { name: /support@romainsire\.com|contact/i }),
    ).toHaveAttribute('href', 'mailto:support@romainsire.com');
    await expect(footer.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/RomainSire/BattleCRM',
    );
    await expect(
      footer.getByRole('link', {
        name: landing.lang === 'fr' ? 'Mentions légales' : 'Legal notice',
      }),
    ).toBeVisible();
    await footer.getByRole('link', { name: landing.other.name }).click();
    await expect(page).toHaveURL(SITE + landing.other.path);

    expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
    expect(elsewhere).toEqual([]);
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`axe finds nothing on the landing in the ${theme} theme`, async ({ page }) => {
    for (const landing of PAGES) {
      await page.goto(SITE + landing.path);
      // Firefox under Playwright drops the emulated scheme as it navigates.
      await page.emulateMedia({ colorScheme: theme });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAxeViolations(page, `${landing.path} (${theme})`);
    }
  });
}

test('the landing follows the colour scheme of the system', async ({ page }) => {
  await page.goto(SITE + '/');
  await page.emulateMedia({ colorScheme: 'light' });
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  expect(light).toBe('rgb(255, 255, 255)');
  expect(dark).toBe('rgb(24, 24, 27)');
});

test('the legal notice names the publisher and the host (LCEN)', async ({ page }) => {
  for (const path of ['/mentions-legales', '/en/legal-notice']) {
    await page.goto(SITE + path);
    const main = page.getByRole('main');
    await expect(main).toContainText('Romain Siré EI');
    await expect(main).toContainText('10 El Plaçal, 66500 Mosset');
    await expect(main).toContainText('+33 6 79 88 79 56');
    await expect(main).toContainText('support@romainsire.com');
    await expect(main).toContainText('Hostinger International Ltd');
    await expect(main).toContainText('61 Lordou Vironos Street, 6023 Larnaca');
    await expect(main).toContainText('2004-575');
  }
});

test('hashed assets are immutable, a missing page is a static 404', async ({ page, request }) => {
  await page.goto(SITE + '/');
  const stylesheet = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
  expect(stylesheet).toMatch(/^\/_astro\//);
  const asset = await request.get(SITE + (stylesheet ?? ''));
  expect(asset.status()).toBe(200);
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');

  const missing = await page.goto(SITE + '/nowhere');
  expect(missing?.status()).toBe(404);
  expect(missing?.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'BattleCRM' }).first()).toHaveAttribute('href', '/');
});

/** The home page in each language: its sections, in the order of spec landing §2, each listed in the header. */
const HOMES = [
  {
    path: '/',
    sections: ['Le problème', 'Comment ça marche', 'Au quotidien', 'Principes'],
    curious: 'Pour les curieux',
    curiousFigures: ['85 %', '10 Essais terminés', '5 succès', '25 Essais'],
  },
  {
    path: '/en/',
    sections: ['The problem', 'How it works', 'Day to day', 'Principles'],
    curious: 'For the curious',
    curiousFigures: ['85%', '10 finished Trials', '5 successes', '25 Trials'],
  },
] as const;

const ADR_0001 =
  'https://github.com/RomainSire/BattleCRM/blob/main/docs/adr/0001-regle-de-victoire-bayesienne-sans-verrou.md';

for (const home of HOMES) {
  test(`${home.path} tells its sections in order, each reached from the header`, async ({
    page,
  }) => {
    await page.goto(SITE + home.path);
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
      ...home.sections,
    ]);

    const nav = page.getByRole('banner').getByRole('navigation');
    for (const name of home.sections) {
      await nav.getByRole('link', { name, exact: true }).click();
      const section = page.getByRole('region', { name, exact: true });
      await expect(section).toBeInViewport();
      expect(new URL(page.url()).hash).toBe(`#${await section.getAttribute('id')}`);
    }
  });

  test.describe(`${home.path} without JavaScript`, () => {
    test.use({ javaScriptEnabled: false });

    test('the curious reader unfolds the Win rule, with its figures and the ADR', async ({
      page,
    }) => {
      await page.goto(SITE + home.path);
      const curious = page.locator('details', { hasText: home.curious });
      await expect(curious).not.toHaveAttribute('open');
      await curious.getByText(home.curious).click();
      for (const figure of home.curiousFigures) await expect(curious).toContainText(figure);
      await expect(curious.getByRole('link', { name: /ADR 0001/ })).toHaveAttribute(
        'href',
        ADR_0001,
      );
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`${home.path} shows the screenshots of the ${theme} theme`, async ({ page }) => {
      await page.goto(SITE + home.path);
      // Firefox under Playwright drops the emulated scheme as it navigates.
      await page.emulateMedia({ colorScheme: theme });
      const screenshots = page.getByRole('main').locator('picture img');
      await expect(screenshots).not.toHaveCount(0);
      for (const image of await screenshots.all()) {
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() => image.evaluate((element: HTMLImageElement) => element.currentSrc))
          .toMatch(
            new RegExp(
              `/screenshots/[a-z-]+\\.${home.path === '/' ? 'fr' : 'en'}\\.${theme}\\.webp$`,
            ),
          );
      }
    });
  }
}

declare global {
  interface Window {
    /** Filled by the init script of `open`. */
    cspViolations: string[];
  }
}
