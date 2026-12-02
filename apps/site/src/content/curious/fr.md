BattleCRM compare les deux Positionnements d'une Battle par une approche bayésienne : le taux de succès de chacun est inconnu, décrit par une loi bêta (a priori uniforme) que mettent à jour ses Essais réussis et sans suite. La Règle de victoire en tire, par un calcul exact, la probabilité que le Challenger soit meilleur que le Champion.

- **Seuil de confiance** : la Battle est concluante quand cette probabilité atteint 85 %, ou tombe à 15 % si c'est le Champion le meilleur. Le seuil se choisit à l'ouverture de la Battle (80, 85, 90 ou 95 %), puis il est figé.
- **Minimum** : aucun Verdict n'est proposé avant 10 Essais terminés par Positionnement et 5 succès au total. Ce minimum n'est pas réglable.
- **Horizon** : par défaut, au plus 25 Essais commencés (hors annulés) par Positionnement, fixés à l'ouverture de la Battle. Atteint sans vainqueur, il conclut la Battle sur une égalité, ou sur des données insuffisantes s'il y a eu moins de 3 succès au total.

Les Verdicts possibles : victoire du Challenger (il devient Champion), titre défendu, égalité, données insuffisantes ou Battle abandonnée. Sauf victoire du Challenger, le Champion garde son titre. Tu peux aussi déclarer un vainqueur que la règle ne désigne pas : le Verdict est alors marqué « désigné par l'Utilisateur » dans l'Historique des Champions.

Pourquoi pas un test statistique classique ? Avec 10 à 25 Essais par Positionnement, il ne conclurait presque jamais. En contrepartie, entre deux Positionnements en réalité équivalents, la règle désigne un vainqueur dans 20 à 30 % des cas environ : se tromper coûte peu, et le titre est remis en jeu à la Battle suivante.

Le raisonnement complet est dans l'[ADR 0001](https://github.com/RomainSire/BattleCRM/blob/main/docs/adr/0001-regle-de-victoire-bayesienne-sans-verrou.md), sur GitHub.
