# 05: Référencement et partage

**What to build:** ce qu'il faut pour que la landing se trouve et se partage bien : titre et description par langue, image Open Graph, sitemap, robots, favicon. Sources : [spec](../spec.md) §6.

**Blocked by:** 01

**Status:** resolved

- [x] `<title>` et `<meta name="description">` par langue et par page
- [x] Image Open Graph statique par langue (logo + accroche), balises `og:` et `twitter:`
- [x] `sitemap.xml` par l'intégration officielle d'Astro, `hreflang` compris ; `robots.txt` qui autorise tout et pointe le sitemap
- [x] Favicon tiré de `BattleCRM_logo.svg`
- [x] Aucune ressource d'un autre domaine (vérifié par le test e2e)

## Comments

**2026-12-02, implémentation (agent).**

- `BaseLayout` prend une `description` et écrit pour chaque page : `<meta name="description">`, `og:type/site_name/locale/url/title/description/image(+type, dimensions, alt)` et `twitter:card` (`summary_large_image`). Textes dans `site_meta_*` (description de l'accueil, des mentions légales, texte alternatif de l'image) ; le titre de l'accueil reste `site_title`.
- Images Open Graph `apps/site/public/og/{fr,en}.png` (1200 × 630, logo + nom + accroche `site_tagline`), versionnées. Pour les refaire : `pnpm --filter @battlecrm/site og-images` (ImageMagick 7 + jq).
- `@astrojs/sitemap` : `sitemap-index.xml` → `sitemap-0.xml`. Un `serialize` remet chaque page à son adresse canonique (sans `/` final pour les mentions légales) et ajoute ses `hreflang` fr/en/x-default depuis `routes` (l'option `i18n` de l'intégration ne sait pas associer `/mentions-legales` et `/en/legal-notice`). La 404 n'y figure pas.
- `public/robots.txt` : tout autorisé, pointe `sitemap-index.xml`.
- Favicon : `/logo.svg` (copie nettoyée de `BattleCRM_logo.svg`, déjà dans le site), plus `apple-touch-icon.png` repris de l'app.
- e2e (`site.spec.ts`) : balises par page, image et favicon servis, robots et sitemap ; le test existant vérifie déjà qu'aucune requête ne part vers un autre domaine.
