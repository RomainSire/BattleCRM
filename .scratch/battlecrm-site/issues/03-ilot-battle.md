# 03: Îlot Battle

**What to build:** une mini-Battle interactive dans « Comment ça marche » : le visiteur ajoute des Essais de chaque côté et voit la Règle de victoire réagir, avec le calcul de `packages/domain`. Sources : [spec](../spec.md) §4.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] TypeScript sans framework, îlot Astro, calcul importé de `packages/domain` (aucune copie de la règle)
- [ ] Scénario de départ déjà en cours ; « Recommencer » y ramène
- [ ] Ajouter un succès ou un sans suite à chaque Positionnement
- [ ] Jauge de probabilité, minima atteints ou non, état : pas encore concluante, concluante, Horizon atteint
- [ ] Sans JS : état de départ figé et lisible
- [ ] Clavier ; annonce `aria-live` au changement d'état ; FR et EN
- [ ] Tests : chaque état est atteignable et affiché
