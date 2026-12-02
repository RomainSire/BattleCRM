# 05: Référencement et partage

**What to build:** ce qu'il faut pour que la landing se trouve et se partage bien : titre et description par langue, image Open Graph, sitemap, robots, favicon. Sources : [spec](../spec.md) §6.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `<title>` et `<meta name="description">` par langue et par page
- [ ] Image Open Graph statique par langue (logo + accroche), balises `og:` et `twitter:`
- [ ] `sitemap.xml` par l'intégration officielle d'Astro, `hreflang` compris ; `robots.txt` qui autorise tout et pointe le sitemap
- [ ] Favicon tiré de `BattleCRM_logo.svg`
- [ ] Aucune ressource d'un autre domaine (vérifié par le test e2e)
