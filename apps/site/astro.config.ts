import sitemap, { type SitemapItem } from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

import { locales, routes } from './src/i18n.ts';

const site = 'https://battlecrm.romainsire.com';

const href = (path: string) => new URL(path, site).href;
/** `/mentions-legales/` and `/mentions-legales` are the same page. */
const trim = (path: string) => (path.length > 1 ? path.replace(/\/$/, '') : path);

/**
 * A sitemap entry at the page's canonical address, with its address in every language, as its
 * `hreflang` links give them. The integration's own `i18n` option cannot pair /mentions-legales with
 * /en/legal-notice, and it writes `/mentions-legales/` where the canonical has no slash.
 */
function serialize(item: SitemapItem): SitemapItem {
  const path = trim(new URL(item.url).pathname);
  for (const page of Object.values(routes)) {
    const locale = locales.find((candidate) => trim(page[candidate]) === path);
    if (!locale) continue;
    return {
      ...item,
      url: href(page[locale]),
      links: [
        ...locales.map((lang) => ({ lang, url: href(page[lang]) })),
        { lang: 'x-default', url: href(page.fr) },
      ],
    };
  }
  return item;
}

// A static site, served by the nginx of the web image on SITE_HOST (spec landing §8).
export default defineConfig({
  site,
  // `/mentions-legales` is mentions-legales/index.html, which nginx serves without a redirect.
  trailingSlash: 'ignore',
  build: {
    // The CSP allows no inline style: every stylesheet is a file under /_astro/.
    inlineStylesheets: 'never',
  },
  // sitemap-index.xml, which robots.txt points to (spec landing §6).
  integrations: [sitemap({ serialize })],
  vite: {
    plugins: [tailwindcss()],
  },
});
