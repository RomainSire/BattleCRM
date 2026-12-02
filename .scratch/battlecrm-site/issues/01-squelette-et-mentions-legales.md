# 01: Squelette servi en production, avec les mentions légales

**What to build:** un workspace `apps/site` (Astro statique) servi par l'image `web` sur `SITE_HOST`, en FR et en EN, avec une page d'accueil provisoire (logo, une phrase, « Se connecter », la mention « inscriptions fermées pour l'instant ») et les mentions légales complètes. La première page publique porte déjà les mentions légales (LCEN). Sources : [spec](../spec.md) §1, §6, §7, §8.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `apps/site` (`@battlecrm/site`) : Astro statique, jetons de `packages/theme`, polices système, `prefers-color-scheme`
- [ ] Textes courts dans Paraglide (`packages/i18n`, clés `site_`) ; mentions légales en Markdown, un fichier par langue
- [ ] `/` et `/en/`, `/mentions-legales` et `/en/legal-notice`, `hreflang`, sélecteur de langue, aucune redirection
- [ ] Mentions légales conformes au §7 de la spec
- [ ] Pied de page : contact, GitHub, mentions légales, langue
- [ ] Dockerfile `web` : build de la landing, `dist` copié dans `/usr/share/nginx/html/site`
- [ ] nginx `SITE_HOST` : fichiers statiques, 404 statique, `/_astro/` immuable, le reste `no-cache`, en-têtes de sécurité
- [ ] `pnpm check` inclut `astro check` et le build ; un test e2e (FR, EN, mentions légales, axe)
- [ ] Ligne `apps/site` dans le tableau des workspaces du README
