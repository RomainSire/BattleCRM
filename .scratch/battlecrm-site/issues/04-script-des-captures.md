# 04: Script des captures

**What to build:** une commande, lancée à la demande contre la pile e2e, qui remplit un compte avec des données fictives crédibles et photographie sept écrans de l'app en FR/EN et en clair/sombre, dans `apps/site`. Sources : [spec](../spec.md) §5.

**Blocked by:** 01

**Status:** resolved

- [x] Script Playwright dans `e2e/`, hors de la suite lancée en CI ; une commande documentée dans le README
- [x] Données fictives crédibles (faux noms, fausses ESN, Battles avec un Historique des Champions)
- [x] Écrans : Aujourd'hui, kanban du Funnel, Battle ouverte, Historique des Champions, Cercle, Indicateurs, popup de l'extension seul (rien de LinkedIn)
- [x] Quatre variantes par écran, écrites dans `apps/site` et versionnées, à une taille raisonnable pour le web
- [x] La page les affiche à la place des images provisoires

## Comments

**2026-12-02, implémentation (agent).**

- `pnpm screenshots` (racine) lance `e2e/screenshots.config.ts`, une config Playwright à part (testDir `e2e/screenshots`) : la suite `pnpm e2e` et la CI ne la voient pas. Commande documentée dans le README (« Captures de la landing page ») : `pnpm e2e:up && pnpm screenshots; pnpm e2e:down`.
- `e2e/screenshots/scene.ts` : l'histoire fictive, pure, en FR et en EN (faux noms, fausses ESN et faux clients finaux). Trois Battles à l'Approche : deux closes (victoire du Challenger, titre défendu, prouvés par les données, avec Enseignement) et une ouverte, minimum atteint mais pas encore concluante (84 % pour un seuil de 90 %). Testée dans le projet Vitest `screenshots` : Verdicts conformes à la Règle de victoire de `packages/domain`, autant d'Essais de chaque côté, dates cohérentes, noms uniques, aucun mot à éviter, même histoire dans les deux langues.
- `e2e/screenshots/seed.ts` écrit la scène par l'API, comme la SPA (Tirage révélé puis Positionnement utilisé, réponses, Relances, Prises de nouvelles), puis recule en base les dates que l'API prend à son horloge (ouverture et clôture des Battles, changements d'État et d'Étape) pour que l'Historique et les Indicateurs s'étalent sur six mois.
- `capture.spec.ts` : un compte par langue (`claire.dubois@example.com`, `alex.morgan@example.com`), 1440 × 900, six écrans de l'app en clair et sombre ; le popup de l'extension est le build réel de `apps/extension`, servi seul avec un faux `browser` qui répond à la place du background (un profil lu, formulaire d'ajout pré-rempli) : rien de LinkedIn. Les PNG sont encodés en WebP par Chromium lui-même (qualité 0,8), sans bibliothèque d'image.
- 28 images dans `apps/site/public/screenshots/<écran>.<langue>.<thème>.webp` (1,2 Mo en tout, 56 Ko au plus), versionnées. « La page les affiche » : elles sont écrites exactement aux chemins que le balisage `<picture>` du ticket 02 utilise (convention partagée), et remplacent ses images provisoires à la fusion ; aucun balisage touché ici.
- `signUp` (fixtures e2e) prend désormais une langue et une adresse facultatives ; `database` et `TIME_ZONE` sont exportés pour le script.
