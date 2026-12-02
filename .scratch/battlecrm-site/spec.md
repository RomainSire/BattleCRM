# Spec landing page : BattleCRM

Status: ready-for-agent
Source : session de grilling du 2026-12-02 (22 questions, toutes tranchées). Complète la [spec stack](../battlecrm-stack/spec.md) §4, qui renvoie ici.

La landing présente BattleCRM : le problème qu'il résout, ses concepts, son quotidien, ses principes. C'est une **vitrine seule** : pas de compte de démo, pas d'inscription, aucune donnée collectée.

**Ce qui fait foi.** Le vocabulaire vient de [`CONTEXT.md`](../../CONTEXT.md). La spec stack et la [spec UX](../battlecrm-ux/spec.md) (jetons, accessibilité) valent ici partout où cette spec ne dit rien d'autre.

**Tout le code est en anglais** (fichiers, identifiants, clés de messages, commentaires). Le texte de la page est en français et en anglais US.

**Rien d'obligatoire à la main** : relire la page dans un vrai navigateur est suggéré, jamais imposé.

---

## 1. Lecteurs et appel à l'action

- **Lecteurs** : d'abord les freelances qui pourraient devenir Utilisateurs plus tard (le produit, le problème, les concepts) ; ensuite, discrètement, ceux qui découvrent le travail de Romain (clients, ESN, recruteurs, devs), menés vers le dépôt GitHub public.
- **En-tête** : « Se connecter » vers `https://app.battlecrm.romainsire.com`. Aucune mention de l'état des inscriptions (retirée le 2026-12-02) : la page ne lit pas `SIGNUPS_OPEN`.
- **Pied de page** : « Me contacter » (e-mail des mentions légales, §7), « Voir le code sur GitHub » (`https://github.com/RomainSire/BattleCRM`), mentions légales, choix de la langue.
- **Pas de liste d'attente** : elle ouvrirait le chantier RGPD (spec stack §16) trop tôt.

## 2. Forme

- **Une seule longue page**, avec des ancres listées dans l'en-tête, plus la page des mentions légales.
- **Le fil, dans cet ordre** :
  1. **Accroche** : trouver la façon de se présenter qui marche, même avec peu de contacts. Une capture et « Se connecter ».
  2. **Le problème** : un freelance contacte quelques dizaines de personnes par mois, trop peu pour un A/B test classique.
  3. **Comment ça marche**, en 4 temps : Funnel d'Étapes → Positionnements → Battle (Champion contre Challenger) → Règle de victoire et Historique des Champions. L'îlot Battle (§4) se place ici, avec le bloc dépliable « Pour les curieux » (§3).
  4. **Au quotidien** : Aujourd'hui, Relances (rien d'automatique), Cercle d'alliés, Indicateurs et Objectifs, extension Firefox.
  5. **Principes** : c'est toujours l'Utilisateur qui décide (rien d'automatique, il clôt la Battle), données isolées, consultable hors ligne, FR/EN, clair/sombre, accessible, code ouvert.
  6. **Pied de page** (§1).

## 3. Texte

- **Tutoiement**, comme l'app (« Trouve la façon de te présenter qui marche »).
- **Vocabulaire** : « A/B tester » est permis comme verbe, pour présenter l'idée (accroche, Le problème). Dès « Comment ça marche », la page emploie les termes du glossaire avec leurs majuscules (Battle, Champion, Challenger, Positionnement, Essai, Étape, Funnel…), chacun introduit par une phrase en langage courant. Jamais « campagne », « prospect », « lead » ni « pipeline ». En anglais, ce sont les termes `_EN_` du glossaire.
- **Statistiques** : dans le corps, en langage courant (« BattleCRM te dit quand un Positionnement a au moins 85 % de chances d'être meilleur, et c'est toi qui tranches »). Le bloc dépliable « Pour les curieux » (`<details>`) donne la règle bayésienne, les minima (10 Essais terminés par Positionnement, 5 succès au total), l'Horizon (25), les Verdicts possibles, et renvoie à l'[ADR 0001](../../docs/adr/0001-regle-de-victoire-bayesienne-sans-verrou.md) sur GitHub. Les chiffres sont ceux des valeurs par défaut de `packages/domain`.
- **Où vit le texte** : les textes courts dans Paraglide (`packages/i18n`, clés préfixées `site_`), comme dans l'app. Une clé manquante casse la compilation. La prose (mentions légales, « Pour les curieux ») est en Markdown, un fichier par langue, dans `apps/site`.

## 4. Îlot Battle

- Une mini-Battle interactive, **seul JavaScript de la page** : du TypeScript sans framework (pas de React), dans un îlot Astro, qui appelle la Règle de victoire de `packages/domain`, la même que l'app.
- **État de départ** : un scénario déjà en cours (par ex. Champion 4 succès sur 11, Challenger 7 sur 12).
- **Gestes** : ajouter un Essai (succès ou sans suite) de chaque côté, et « Recommencer », qui ramène au scénario de départ.
- **Affichage** : la probabilité que chacun soit meilleur (une jauge), les minima atteints ou non, et l'état : « pas encore concluante », « concluante : tu peux clôturer » ou « Horizon atteint ».
- **Apparence** : celle du panneau de Battle de l'app, comme sur les captures : les pastilles Champion et Challenger (libellés de Positionnements), la jauge à zones de seuil, la phrase, le bandeau et le Suivi, avec les messages de l'app.
- **Sans JS**, l'îlot montre l'état de départ, figé, avec son texte : rien ne manque à la lecture.
- Accessible au clavier, avec une annonce `aria-live` quand l'état change.

## 5. Visuels

- **Captures réelles** de l'app, avec des données fictives crédibles (faux noms, fausses ESN), en FR/EN et en clair/sombre. Sept écrans : Aujourd'hui, le kanban du Funnel, une Battle ouverte avec sa jauge, l'Historique des Champions, le Cercle, les Indicateurs, et le popup de l'extension **seul**. Rien de LinkedIn n'apparaît : le texte dit « sur un profil LinkedIn ».
- **Produites par un script Playwright** dans `e2e/`, lancé **à la demande** (pas en CI) contre la pile e2e. Il remplit un compte, photographie chaque écran dans les quatre variantes et écrit les images dans `apps/site`, où elles sont versionnées. Une seule commande refait toutes les captures.
- **Thème** : la page suit `prefers-color-scheme`, sans bouton de bascule. Les captures s'affichent dans le thème courant (`<picture>` + `media`). Les jetons viennent de `packages/theme`, avec les polices système. Aucune police web.

## 6. URLs, référencement, partage

- `/` en français, `/en/` en anglais. `hreflang` sur chaque page, sélecteur de langue dans l'en-tête et le pied de page, **aucune redirection** selon `Accept-Language`.
- Mentions légales : `/mentions-legales` et `/en/legal-notice`.
- `<title>` et description par langue, une image Open Graph statique par langue (logo + accroche), `sitemap.xml` (intégration officielle d'Astro), un `robots.txt` qui autorise tout, un favicon tiré de `BattleCRM_logo.svg`.
- **Aucune ressource tierce** : rien ne part vers un autre domaine (ni police, ni script, ni image).
- **Aucune statistique de visite**, donc aucun cookie et aucun bandeau. On reverra la question si le besoin apparaît ; les logs de Traefik et de nginx donnent un ordre de grandeur.

## 7. Mentions légales

Mêmes informations que celles du portfolio ([romainsire.com/mentions-legales](https://romainsire.com/mentions-legales), relu le 2026-12-02), en Markdown par langue :

- **Base** : articles 6-III et 19 de la loi n° 2004-575 du 21 juin 2004 (LCEN).
- **Éditeur et directeur de la publication** : Romain Siré EI, 10 El Plaçal, 66500 Mosset, France ; +33 6 79 88 79 56 ; support@romainsire.com.
- **Hébergeur** : Hostinger International Ltd, 61 Lordou Vironos Street, 6023 Larnaca, Chypre ; contact par hostinger.fr/contact. Le site est servi depuis un VPS administré par l'éditeur.
- **Propriété intellectuelle** : le code est ouvert sur GitHub ; l'identité visuelle et les textes restent à l'éditeur.
- **Données personnelles** : la landing ne dépose aucun cookie et ne collecte aucune donnée personnelle. Le serveur garde des journaux techniques (IP, date, page, navigateur), pour l'exploitation et la sécurité seulement. La politique de confidentialité **de l'app** relève du chantier de la spec stack §16 et n'est pas couverte ici.

## 8. Build, service, tests

- **Workspace** `apps/site` (`@battlecrm/site`), Astro statique, qui dépend de `@battlecrm/i18n`, `@battlecrm/theme` et `@battlecrm/domain`.
- **Image `web`** : le Dockerfile construit aussi `@battlecrm/site` et copie son `dist` dans `/usr/share/nginx/html/site`.
- **nginx**, bloc `SITE_HOST` : sert les fichiers statiques (`try_files $uri $uri/ =404`), avec une page 404 statique ; `/_astro/` en cache immuable, le reste en `no-cache` ; mêmes en-têtes de sécurité que l'app. La landing reste en ligne quand l'API redémarre.
- **`pnpm check`** inclut `astro check` et le build de la landing.
- **e2e** : un test minimal. La page répond en FR et en EN, les mentions légales aussi, et axe ne trouve rien.
- **Release** : inchangée. La landing part avec l'image `web` à chaque tag.

## 9. Hors de cette spec

- Compte de démo, liste d'attente, ouverture des inscriptions.
- Politique de confidentialité de l'app (spec stack §16).
- Statistiques de visite.

## 10. Découpage

Tickets dans [`issues/`](issues/) :

1. [Squelette servi en production, avec les mentions légales](issues/01-squelette-et-mentions-legales.md) : les mentions légales viennent dès la première page publique (LCEN), donc dans ce ticket
2. [Contenu de la page](issues/02-contenu-de-la-page.md)
3. [Îlot Battle](issues/03-ilot-battle.md)
4. [Script des captures](issues/04-script-des-captures.md)
5. [Référencement et partage](issues/05-referencement-et-partage.md)
