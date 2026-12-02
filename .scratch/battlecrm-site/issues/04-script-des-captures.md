# 04: Script des captures

**What to build:** une commande, lancée à la demande contre la pile e2e, qui remplit un compte avec des données fictives crédibles et photographie sept écrans de l'app en FR/EN et en clair/sombre, dans `apps/site`. Sources : [spec](../spec.md) §5.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Script Playwright dans `e2e/`, hors de la suite lancée en CI ; une commande documentée dans le README
- [ ] Données fictives crédibles (faux noms, fausses ESN, Battles avec un Historique des Champions)
- [ ] Écrans : Aujourd'hui, kanban du Funnel, Battle ouverte, Historique des Champions, Cercle, Indicateurs, popup de l'extension seul (rien de LinkedIn)
- [ ] Quatre variantes par écran, écrites dans `apps/site` et versionnées, à une taille raisonnable pour le web
- [ ] La page les affiche à la place des images provisoires
