# 01: Squelette servi en production, avec les mentions légales

**What to build:** un workspace `apps/site` (Astro statique) servi par l'image `web` sur `SITE_HOST`, en FR et en EN, avec une page d'accueil provisoire (logo, une phrase, « Se connecter », la mention « inscriptions fermées pour l'instant ») et les mentions légales complètes. La première page publique porte déjà les mentions légales (LCEN). Sources : [spec](../spec.md) §1, §6, §7, §8.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `apps/site` (`@battlecrm/site`) : Astro statique, jetons de `packages/theme`, polices système, `prefers-color-scheme`
- [x] Textes courts dans Paraglide (`packages/i18n`, clés `site_`) ; mentions légales en Markdown, un fichier par langue
- [x] `/` et `/en/`, `/mentions-legales` et `/en/legal-notice`, `hreflang`, sélecteur de langue, aucune redirection
- [x] Mentions légales conformes au §7 de la spec
- [x] Pied de page : contact, GitHub, mentions légales, langue
- [x] Dockerfile `web` : build de la landing, `dist` copié dans `/usr/share/nginx/html/site`
- [x] nginx `SITE_HOST` : fichiers statiques, 404 statique, `/_astro/` immuable, le reste `no-cache`, en-têtes de sécurité
- [x] `pnpm check` inclut `astro check` et le build ; un test e2e (FR, EN, mentions légales, axe)
- [x] Ligne `apps/site` dans le tableau des workspaces du README

## Comments

**2026-12-02, implémentation (agent).**

- **Workspace `apps/site`** (`@battlecrm/site`) : Astro 7 statique, Tailwind 4 par `@tailwindcss/vite`, `@battlecrm/theme/theme.css` importé tel quel, polices système. Scripts `dev`, `build`, `typecheck` (`astro check`), avec `ASTRO_TELEMETRY_DISABLED=1`. `typescript@6` en devDependency de ce seul workspace : `@astrojs/check` ne prend pas encore TypeScript 7.
- **Thème sans JavaScript** : les jetons de `packages/theme` portent les deux thèmes par `light-dark()` ; `.dark` ne fait plus que poser `color-scheme: dark`. La SPA garde sa classe `dark` (l'axe e2e de l'app passe toujours en clair et en sombre), la landing pose `color-scheme: light dark` et suit le système.
- **Pages** : `src/pages/` ne fait que choisir la langue (`index.astro`, `en/index.astro`, `mentions-legales.astro`, `en/legal-notice.astro`, plus un `404.astro` bilingue). Le gabarit commun est `src/layouts/BaseLayout.astro` (head avec `canonical` et `hreflang` fr/en/x-default, en-tête, pied de page), avec deux slots : `head` (balises meta, ticket 05) et `nav` (ancres de l'en-tête, ticket 02). L'accueil est `src/components/home/HomePage.astro`, une section par composant (pour l'instant `Hero.astro`). La table des adresses par langue est `src/i18n.ts` (`routes`), les liens externes `src/links.ts`.
- **Textes** : clés Paraglide `site_*` dans `packages/i18n`, appelées `m.site_x({}, { locale })`, jamais par la locale globale ; une clé absente fait échouer `astro check`. Mentions légales en Markdown : `src/content/legal/{fr,en}.md`, conformes au §7.
- **En-tête** : logo, autre langue, « Se connecter » vers l'app et « Inscriptions fermées pour l'instant » (texte fixe, à retirer à la main). **Pied de page** : contact (mailto), GitHub, mentions légales, autre langue.
- **Service** : le Dockerfile `web` construit aussi la landing et copie `apps/site/dist` dans `/usr/share/nginx/html/site`. nginx `SITE_HOST` : `try_files $uri $uri/index.html =404` plutôt que `$uri $uri/` (le test e2e a montré que `$uri/` redirige `/mentions-legales` vers `/mentions-legales/`, contraire au « aucune redirection »), `error_page 404 /404.html`, `/_astro/` immuable, le reste `no-cache`, mêmes en-têtes de sécurité. `build.inlineStylesheets: 'never'` pour la CSP sans style inline. `.dockerignore` laisse passer `e2e/tsconfig.json` : référencé par le `tsconfig.json` racine, son absence cassait le chargement de la config Astro dans l'image.
- **Vérifications** : `pnpm typecheck` lance aussi `astro check`, `pnpm check` finit par le build de la landing (la CI le faisait déjà par `pnpm build`). Test e2e `e2e/tests/site.spec.ts` (sur `http://site.localhost:8080`) : 4 pages en 200 sans redirection, langue, en-tête, `hreflang`, pied de page et bascule de langue, aucune requête vers un autre domaine, aucune violation CSP, axe en clair et en sombre, suivi du thème système, mentions LCEN, `/_astro/` immuable et 404 statique. Le test « l'hôte de la landing répond 204 » de `smoke.spec.ts` est retiré.
- **Catalogue** : `vite` passe à `^8.3.8` (la version d'Astro) ; `prettier-plugin-astro` formate les `.astro`.
- **Reste** : rien pour ce ticket. Contenu (02), îlot (03), captures (04), titres, Open Graph, sitemap, robots et favicon (05) suivent. Relire la page dans un vrai navigateur reste suggéré.
