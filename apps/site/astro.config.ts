import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// A static site, served by the nginx of the web image on SITE_HOST (spec landing §8).
export default defineConfig({
  site: 'https://battlecrm.romainsire.com',
  // `/mentions-legales` is mentions-legales/index.html, which nginx serves without a redirect.
  trailingSlash: 'ignore',
  build: {
    // The CSP allows no inline style: every stylesheet is a file under /_astro/.
    inlineStylesheets: 'never',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
