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
    heading: 'Trouve la façon de te présenter qui marche, même avec peu de contacts.',
    signIn: 'Se connecter',
    other: { name: 'English', path: '/en/' },
  },
  {
    path: '/en/',
    lang: 'en',
    heading: 'Find the way to introduce yourself that works, even with few contacts.',
    signIn: 'Sign in',
    other: { name: 'Français', path: '/' },
  },
  {
    path: '/mentions-legales',
    lang: 'fr',
    heading: 'Mentions légales',
    signIn: 'Se connecter',
    other: { name: 'English', path: '/en/legal-notice' },
  },
  {
    path: '/en/legal-notice',
    lang: 'en',
    heading: 'Legal notice',
    signIn: 'Sign in',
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
    // The header leads to the app (spec landing §1).
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: landing.signIn })).toHaveAttribute(
      'href',
      'https://app.battlecrm.romainsire.com',
    );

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
      // Firefox under Playwright drops the emulated scheme as it navigates. Reduced motion: what
      // rises into view as it is scrolled to is there at once, so axe reads it whole.
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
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

test.describe('the Battle island', () => {
  test('reaches every state from the keyboard, announces it, and starts over', async ({ page }) => {
    const { elsewhere } = await open(page, '/');
    const island = page.getByRole('region', { name: 'Essaie une Battle' });
    const state = island.locator('[aria-live="polite"]');
    // The two Positionings of the Battle, as in the app: the Champion, then the Challenger.
    const champion = island.getByRole('group', { name: 'Mail + CV joint' });
    const challenger = island.getByRole('group', { name: 'Message LinkedIn perso' });
    const add = async (side: typeof champion, name: 'Succès' | 'Sans suite', times = 1) => {
      const button = side.getByRole('button', { name });
      await button.focus();
      for (let index = 0; index < times; index += 1) await page.keyboard.press('Enter');
    };

    // A Battle already under way, one Trial away from conclusive (spec landing §4).
    await expect(state).toHaveText('Pas encore concluante');
    await expect(island).toContainText(
      'Message LinkedIn perso a 84 % de chances de faire mieux que Mail + CV joint.',
    );
    await expect(island).toContainText('Mail + CV joint : 11/10 terminés · 11/25 commencés');

    await add(challenger, 'Succès');
    await expect(state).toHaveText('Concluante : tu peux clôturer');
    await expect(island).toContainText("C'est toi qui décides de clôturer la Battle.");
    await expect(island).toContainText('Message LinkedIn perso : 13/10 terminés');

    await island.getByRole('button', { name: 'Recommencer' }).press('Enter');
    await expect(state).toHaveText('Pas encore concluante');
    await expect(island).toContainText('Message LinkedIn perso : 12/10 terminés');

    // Champion 12 out of 25, Challenger 12 out of 25: the Horizon, with no winner.
    await add(champion, 'Succès', 8);
    await add(champion, 'Sans suite', 6);
    await add(challenger, 'Succès', 5);
    await add(challenger, 'Sans suite', 8);
    await expect(state).toHaveText('Horizon atteint');
    await expect(island).toContainText('égalité. Mail + CV joint garde son titre');
    await expect(champion.getByRole('button', { name: 'Succès' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
    expect(elsewhere).toEqual([]);
  });

  test('speaks English on the English page', async ({ page }) => {
    await page.goto(SITE + '/en/');
    const island = page.getByRole('region', { name: 'Try a Battle' });
    await island
      .getByRole('group', { name: 'Personal LinkedIn note' })
      .getByRole('button', { name: 'Success' })
      .click();
    await expect(island.locator('[aria-live="polite"]')).toHaveText('Conclusive: you can close it');
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('shows the starting state, whole, with no dead button', async ({ page }) => {
      await page.goto(SITE + '/');
      const island = page.getByRole('region', { name: 'Essaie une Battle' });
      await expect(island).toContainText('Pas encore concluante');
      await expect(island).toContainText('Mail + CV joint : 11/10 terminés · 11/25 commencés');
      await expect(island).toContainText('Il en faut 85 % pour conclure.');
      await expect(island.getByRole('button')).toHaveCount(0);
    });
  });
});

/** The home page in each language: its sections, in the order of spec landing §2, each listed in the header. */
const HOMES = [
  {
    path: '/',
    sections: ['Le problème', 'Comment ça marche', 'Au quotidien', 'Principes'],
    callToAction: "Mets ta façon de te présenter à l'épreuve.",
    curious: 'Pour les curieux',
    curiousFigures: ['85 %', '10 Essais terminés', '5 succès', '25 Essais'],
  },
  {
    path: '/en/',
    sections: ['The problem', 'How it works', 'Day to day', 'Principles'],
    callToAction: 'Put the way you introduce yourself to the test.',
    curious: 'For the curious',
    curiousFigures: ['85%', '10 finished Trials', '5 Successes', '25 Trials'],
  },
] as const;

const ADR_0001 =
  'https://github.com/RomainSire/BattleCRM/blob/main/docs/adr/0001-regle-de-victoire-bayesienne-sans-verrou.md';

for (const home of HOMES) {
  test(`${home.path} tells its sections in order, each reached from the header`, async ({
    page,
  }) => {
    await page.goto(SITE + home.path);
    // The sections, then the closing call to action.
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
      ...home.sections,
      home.callToAction,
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

/** The address the landing is published at: canonical, Open Graph and sitemap URLs use it. */
const PUBLIC = 'https://battlecrm.romainsire.com';

const META = [
  {
    path: '/',
    locale: 'fr_FR',
    title: 'BattleCRM : trouve la façon de te présenter qui marche',
    description:
      "BattleCRM compare tes Positionnements, Champion contre Challenger, et te dit quand l'un fait mieux que l'autre, même avec quelques dizaines de contacts par mois.",
    image: '/og/fr.png',
  },
  {
    path: '/en/',
    locale: 'en_US',
    title: 'BattleCRM: find the way to introduce yourself that works',
    description:
      'BattleCRM pits your Positionings against each other, Champion against Challenger, and tells you when one does better, even with a few dozen contacts a month.',
    image: '/og/en.png',
  },
  {
    path: '/mentions-legales',
    locale: 'fr_FR',
    title: 'Mentions légales · BattleCRM',
    description: 'Mentions légales de BattleCRM : éditeur, hébergeur, données personnelles.',
    image: '/og/fr.png',
  },
  {
    path: '/en/legal-notice',
    locale: 'en_US',
    title: 'Legal notice · BattleCRM',
    description: 'Legal notice of BattleCRM: publisher, host, personal data.',
    image: '/og/en.png',
  },
] as const;

const meta = (page: Page, attribute: 'name' | 'property', key: string) =>
  page.locator(`meta[${attribute}="${key}"]`);

for (const landing of META) {
  test(`${landing.path} has its title, description and sharing card`, async ({ page, request }) => {
    await page.goto(SITE + landing.path);

    await expect(page).toHaveTitle(landing.title);
    await expect(meta(page, 'name', 'description')).toHaveAttribute('content', landing.description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new URL(landing.path, PUBLIC).href,
    );

    // Open Graph and Twitter: the same title and description, the image of the language.
    await expect(meta(page, 'property', 'og:type')).toHaveAttribute('content', 'website');
    await expect(meta(page, 'property', 'og:site_name')).toHaveAttribute('content', 'BattleCRM');
    await expect(meta(page, 'property', 'og:locale')).toHaveAttribute('content', landing.locale);
    await expect(meta(page, 'property', 'og:url')).toHaveAttribute(
      'content',
      new URL(landing.path, PUBLIC).href,
    );
    await expect(meta(page, 'property', 'og:title')).toHaveAttribute('content', landing.title);
    await expect(meta(page, 'property', 'og:description')).toHaveAttribute(
      'content',
      landing.description,
    );
    await expect(meta(page, 'property', 'og:image')).toHaveAttribute(
      'content',
      PUBLIC + landing.image,
    );
    await expect(meta(page, 'property', 'og:image:width')).toHaveAttribute('content', '1200');
    await expect(meta(page, 'property', 'og:image:height')).toHaveAttribute('content', '630');
    await expect(meta(page, 'property', 'og:image:alt')).toHaveAttribute('content', /^BattleCRM/);
    await expect(meta(page, 'name', 'twitter:card')).toHaveAttribute(
      'content',
      'summary_large_image',
    );

    const image = await request.get(SITE + landing.image);
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toBe('image/png');

    // The favicon is the logo (BattleCRM_logo.svg, cleaned up).
    const icon = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(icon).toBe('/logo.svg');
    const favicon = await request.get(SITE + icon);
    expect(favicon.status()).toBe(200);
    expect(favicon.headers()['content-type']).toContain('image/svg+xml');
    const touchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect((await request.get(SITE + touchIcon)).status()).toBe(200);
  });
}

test('robots.txt allows everything and points to the sitemap, which lists every page', async ({
  request,
}) => {
  const robots = await request.get(SITE + '/robots.txt');
  expect(robots.status()).toBe(200);
  const rules = await robots.text();
  expect(rules).toContain('User-agent: *');
  expect(rules).toContain('Allow: /');
  expect(rules).not.toContain('Disallow');
  expect(rules).toContain(`Sitemap: ${PUBLIC}/sitemap-index.xml`);

  const index = await (await request.get(SITE + '/sitemap-index.xml')).text();
  expect(index).toContain(`<loc>${PUBLIC}/sitemap-0.xml</loc>`);
  const sitemap = await (await request.get(SITE + '/sitemap-0.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  // At their canonical address: no trailing slash on the legal notice.
  expect(new Set(pages)).toEqual(
    new Set(['/', '/en/', '/en/legal-notice', '/mentions-legales'].map((path) => PUBLIC + path)),
  );
  expect(pages).toHaveLength(4);
  // Each page names its other language, legal notice included, though its address differs.
  expect(sitemap).toContain(
    `<xhtml:link rel="alternate" hreflang="en" href="${PUBLIC}/en/legal-notice"/>`,
  );
  expect(sitemap).toContain(
    `<xhtml:link rel="alternate" hreflang="fr" href="${PUBLIC}/mentions-legales"/>`,
  );
  expect(sitemap).toContain(`<xhtml:link rel="alternate" hreflang="en" href="${PUBLIC}/en/"/>`);
  expect(sitemap).not.toContain('404');
});

declare global {
  interface Window {
    /** Filled by the init script of `open`. */
    cspViolations: string[];
  }
}
