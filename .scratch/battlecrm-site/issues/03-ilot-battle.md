# 03: Îlot Battle

**What to build:** une mini-Battle interactive dans « Comment ça marche » : le visiteur ajoute des Essais de chaque côté et voit la Règle de victoire réagir, avec le calcul de `packages/domain`. Sources : [spec](../spec.md) §4.

**Blocked by:** 01

**Status:** resolved

- [x] TypeScript sans framework, îlot Astro, calcul importé de `packages/domain` (aucune copie de la règle)
- [x] Scénario de départ déjà en cours ; « Recommencer » y ramène
- [x] Ajouter un succès ou un sans suite à chaque Positionnement
- [x] Jauge de probabilité, minima atteints ou non, état : pas encore concluante, concluante, Horizon atteint
- [x] Sans JS : état de départ figé et lisible
- [x] Clavier ; annonce `aria-live` au changement d'état ; FR et EN
- [x] Tests : chaque état est atteignable et affiché

## Comments

**2026-12-02, implémentation (agent).**

- **Modèle pur** `apps/site/src/components/home/battle-island.ts` : `STARTING_BATTLE` (Champion 4 succès sur 11, Challenger 7 sur 12, le scénario de la spec, à un Essai de « concluante »), `addTrial` (refusé une fois l'Horizon atteint de ce côté, comme le Tirage de l'app) et `describeBattle(counts, locale)`, qui appelle `evaluateWinRule` de `packages/domain` et rend tous les textes de l'îlot. « Trop tôt » et « en cours » s'affichent tous deux « Pas encore concluante » ; égalité et données insuffisantes, « Horizon atteint » avec leur phrase.
- **Valeurs par défaut** : `DEFAULT_BATTLE_THRESHOLD` (0,85) et `DEFAULT_BATTLE_HORIZON` (25) passent de `packages/contract` à `packages/domain` (`win-rule.ts`), que `contract` réexporte : l'îlot les lit sans tirer Zod dans le bundle de la landing, et la spec les situe dans `packages/domain`.
- **Composant** `BattleIsland.astro` : rendu serveur de l'état de départ (lisible sans JS) ; les gestes (`+ Succès`, `+ Sans suite` de chaque côté, « Recommencer ») et la phrase d'aide portent `hidden` et ne sont révélés que par le script, donc aucun bouton mort sans JS. Le script (TypeScript, sans framework) réécrit les `data-field` à chaque geste ; l'état vit dans une région `aria-live="polite"` réécrite seulement quand il change. Un côté à l'Horizon passe ses boutons en `aria-disabled` (pas `disabled`, pour garder le focus clavier).
- **Jauge** : un `<meter>` natif (P(Champion meilleur) depuis la gauche), stylé par pseudo-éléments Tailwind, `aria-hidden` : la phrase dit tout. Pas d'attribut `style` (CSP).
- **CSP** : le script sort en fichier `/_astro/BattleIsland…js` (~9 Ko, messages Paraglide de l'îlot seulement), aucun `<script>` inline dans `dist`.
- **Placement provisoire** : `HomePage.astro` monte `<BattleIsland locale={locale} level={2} />` sous l'accroche, en attendant `HowItWorks.astro` (ticket 02) ; à la fusion, le déplacer dans le repère `{/* BattleIsland (ticket 03) */}` sans `level` (titre `h3` par défaut).
- **Messages** : bloc `site_battle_*` en fin de `fr.json` / `en.json`.
- **Tests** : projet vitest `site` (node) sur le modèle (départ, concluante, reprise par le Champion, Horizon et égalité, côté plafonné, anglais) ; e2e `site.spec.ts` : chaque état atteint au clavier avec l'annonce, « Recommencer », la page anglaise, et l'état figé sans JavaScript.
