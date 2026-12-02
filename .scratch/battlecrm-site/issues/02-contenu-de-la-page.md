# 02: Contenu de la page

**What to build:** la page d'accueil complète, dans les deux langues, en suivant le fil du §2 : Accroche, Le problème, Comment ça marche (en 4 temps, avec le bloc « Pour les curieux »), Au quotidien, Principes, pied de page. Ancres listées dans l'en-tête. Les emplacements des captures et de l'îlot Battle existent, avec des images provisoires si les tickets 03 et 04 ne sont pas faits. Sources : [spec](../spec.md) §1, §2, §3.

**Blocked by:** 01

**Status:** resolved

- [x] Les six sections du §2, dans l'ordre, FR et EN
- [x] Tutoiement ; vocabulaire du glossaire avec majuscules dès « Comment ça marche », « A/B tester » seulement comme verbe avant ; aucun terme de la ligne _Avoid_
- [x] « Pour les curieux » en `<details>`, Markdown par langue, chiffres conformes aux valeurs par défaut de `packages/domain`, lien vers l'ADR 0001 sur GitHub
- [x] Les captures s'affichent par `<picture>` + `media` selon le thème
- [x] Zéro JavaScript hors de l'îlot
- [x] Test e2e : axe toujours propre, chaque ancre de l'en-tête mène à sa section

## Comments

**2026-12-02, implémentation (agent).**

- **Sections** : un composant par section dans `apps/site/src/components/home/` (`Hero`, `Problem`, `HowItWorks`, `DailyUse`, `Principles`), composées par `HomePage.astro` dans l'ordre du §2 ; le pied de page vient du gabarit (ticket 01). `Section.astro` fait de chaque section une région nommée par son titre `h2`.
- **Ancres** : `sections.ts` liste les sections qui suivent l'accroche (`#problem`, `#how-it-works`, `#daily-use`, `#principles`, mêmes ids dans les deux langues) ; `HomePage.astro` en tire le `<nav>` de l'en-tête (slot `nav`).
- **Accroche** : la phrase d'accroche, une phrase avec « A/B tester », « Se connecter » avec la mention des inscriptions fermées, et la capture d'une Battle ouverte.
- **Textes** : clés `site_hero_*`, `site_problem_*`, `site_how_*`, `site_daily_*`, `site_principles_*`, `site_screenshot_*` et `site_sections`, en un bloc à la fin de `packages/i18n/messages/{fr,en}.json`. Tutoiement ; « A/B tester » seulement comme verbe, dans l'accroche et Le problème ; à partir de « Comment ça marche », termes du glossaire avec majuscules, chacun amené par une phrase en langage courant (termes `_EN_` en anglais).
- **Pour les curieux** : `<details>` en bas de « Comment ça marche », prose dans `src/content/curious/{fr,en}.md` : règle bayésienne, seuil de 85 % (au choix 80, 85, 90 ou 95 %), minimum de 10 Essais terminés par Positionnement et 5 succès au total (`BATTLE_MINIMUM_*` de `packages/domain`), Horizon de 25 par défaut (`DEFAULT_BATTLE_HORIZON`, qui vit dans `packages/contract`), Verdicts, lien vers l'ADR 0001 sur GitHub. Les chiffres sont écrits dans le Markdown : à revoir si ces valeurs changent.
- **Captures** : `Screenshot.astro` (`screen`, `locale`, `alt`) rend un `<picture>` avec une `<source media="(prefers-color-scheme: dark)">` ; fichiers `public/screenshots/<écran>.<langue>.<thème>.webp`. Les 28 images sont **provisoires** (aplats légendés) ; le script du ticket 04 les remplace aux mêmes chemins. Tailles réservées : celles des captures du ticket 04, 1440×900 et 380×860 pour l'extension. Placement : Battle dans l'accroche, Funnel et Historique des Champions dans « Comment ça marche », Aujourd'hui, Cercle, Indicateurs et extension dans « Au quotidien ».
- **Îlot** : emplacement marqué `{/* BattleIsland (ticket 03) */}` au temps 3 de `HowItWorks.astro`. La page ne contient aucun `<script>`.
- **Tests e2e** (`e2e/tests/site.spec.ts`) : sections dans l'ordre et chaque ancre de l'en-tête qui mène à sa section (FR, EN) ; « Pour les curieux » qui se déplie sans JavaScript, avec ses chiffres et le lien vers l'ADR ; captures servies dans la langue et le thème courants. Le test axe existant couvre la page complète.
- **Reste** : rien pour ce ticket. Relire les textes dans un vrai navigateur reste suggéré.
