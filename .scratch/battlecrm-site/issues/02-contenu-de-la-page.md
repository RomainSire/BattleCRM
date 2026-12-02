# 02: Contenu de la page

**What to build:** la page d'accueil complète, dans les deux langues, en suivant le fil du §2 : Accroche, Le problème, Comment ça marche (en 4 temps, avec le bloc « Pour les curieux »), Au quotidien, Principes, pied de page. Ancres listées dans l'en-tête. Les emplacements des captures et de l'îlot Battle existent, avec des images provisoires si les tickets 03 et 04 ne sont pas faits. Sources : [spec](../spec.md) §1, §2, §3.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Les six sections du §2, dans l'ordre, FR et EN
- [ ] Tutoiement ; vocabulaire du glossaire avec majuscules dès « Comment ça marche », « A/B tester » seulement comme verbe avant ; aucun terme de la ligne _Avoid_
- [ ] « Pour les curieux » en `<details>`, Markdown par langue, chiffres conformes aux valeurs par défaut de `packages/domain`, lien vers l'ADR 0001 sur GitHub
- [ ] Les captures s'affichent par `<picture>` + `media` selon le thème
- [ ] Zéro JavaScript hors de l'îlot
- [ ] Test e2e : axe toujours propre, chaque ancre de l'en-tête mène à sa section
