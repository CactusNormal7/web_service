# Partie 1 — Études de cas (~2 h, 9 cas)

Source : `sources/tp.html#partie1` · Résumé du cours : `COURS.md`

Pas de code à exécuter, **pas d'IA**. Aucun cas ne nomme la faille : se mettre à la place de l'attaquant.

**La règle du TP** : une faille se décrit par ce qu'un attaquant peut en faire.
« Il manque une vérification » = 0. « En changeant un chiffre dans l'URL, n'importe quel élève lit les bulletins de toute l'école » = tous les points.

Pour chaque cas (fichier `cas/CASE_N.md`, à reporter ensuite dans `REPONSES-BLOC2.md`) :
- le problème ;
- ce que l'attaquant peut faire, concrètement ;
- la règle du cours (voir les 8 règles dans `COURS.md`) ;
- notre correction.

## Étapes
- [ ] **Cas 1 — Le bulletin de Léa** (12 min) · Intranet d'école, `GET /v1/bulletins/:id` vérifie le jeton mais pas à qui est le bulletin. → correction + 403 ou 404 ?
- [ ] **Cas 2 — Deux réponses, une nuit agitée** (12 min) · Login de boutique : 401 « mot de passe incorrect » vs 404 « aucun compte », 40 000 appels dans la nuit. → nom de l'attaque, 2 problèmes, 3 protections + réponse HTTP exacte.
- [ ] **Cas 3 — Qui es-tu ? Je te crois sur parole** (12 min) · Salle de sport : le jeton est décodé en base64 sans vérification, pas d'`exp`. → devenir `coach` étape par étape, vérifications dans l'ordre.
- [ ] **Cas 4 — Le partenaire nutrition** (12 min) · Une clé d'API partenaire lit les données santé des 12 000 adhérents (300 utilisent l'appli). → RGPD, fuite de la clé, fonctionnement qu'il aurait fallu.
- [ ] **Cas 5 — Le bouton invisible** (12 min) · Bouton export caché côté front, route `/v1/admin/export-clients` sans contrôle de rôle. → différence avec le cas 1, correction + réponse HTTP.
- [ ] **Cas 6 — Le tarif qui n'existe pas** (12 min) · Billetterie : `{ ...req.body }` inséré tel quel, reçu `tarif: "agent", prix: 0, valide: true`. → 3 anomalies, champs client vs serveur, réponse pour un tarif inconnu.
- [ ] **Cas 7 — La recherche** (12 min) · Bibliothèque : SQL construit en collant `req.query.q`. → requêtes générées, table `adherents` en danger ?, correction, et l'ORM ?
- [ ] **Cas 8 — « C'est bon, je l'ai retirée »** (12 min) · Dépôt Git public : clé retirée au commit suivant, `DB_PASSWORD: "admin123"`. → encore accessible ?, 2e problème, première chose à faire.
- [ ] **Cas 9 — Neuf lignes, combien de failles ?** (25 min) · Synthèse : route `updateUser` avec `jwt.decode`, SQL concaténé, `id` du corps, secret dans les logs, `SELECT *` renvoyé. → au moins 5 failles + 2 défauts du bloc 1, réécriture, consignes à une IA.

## Mise en commun
Chaque groupe présente un cas tiré au sort, 2 minutes : la faille, ce que l'attaquant en fait, la correction.

## Format de `REPONSES-BLOC2.md`
```markdown
# Études de cas, bloc 2 — Groupe : ..............

## Cas 1
- Le problème :
- Ce que l'attaquant peut faire, concrètement :
- La règle du cours :
- Notre correction :
```
