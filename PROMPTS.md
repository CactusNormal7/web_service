# Journal de prompts

Prompts envoyés à l'IA (Claude Code), recopiés tels quels, avec le récapitulatif de ce qui a été changé dans le dépôt.

---

# Bloc 2 — Attaquer, puis sécuriser

## Prompt 1 — 11/12/2026
> @tp.html et @coursChap2.html
>
> range les, résume les, fait des étapes etc

**Changements effectués**
- Création du dossier `TP/bloc2/` (structure calquée sur le TP 1).
- `COURS.md` : résumé du chapitre 2 (vocabulaire, les 8 notions, les 8 règles, codes de refus, checklist avant mise en ligne).
- `PARTIE_1.md` : consignes des études de cas + checklist des 9 cas + format de `REPONSES-BLOC2.md`.
- `PARTIE_2.md` : étapes 1 à 12 en checklist (questions à trancher, résultats attendus, preuve, règle concernée) + rendu + barème.
- `CASE_1.md` à `CASE_9.md` : un fichier par cas (énoncé, code, questions, pistes repliées, section Réponses vide). Aucune réponse générée : l'IA est interdite en partie 1.
- Déplacement des sources : `tp.html` → `TP/bloc2/sources/tp.html`, `coursChap2.html` → `TP/bloc2/sources/cours.html`.

**Commit**
```
feat(tp2): ajoute le cours, les consignes et les études de cas du bloc 2
```

## Prompt 2 — 11/12/2026
> organise mieux vis a vis des differents tp
>
> que ça suite une strucutre plus claire

**Changements effectués**
- Même structure pour les deux TP : `TP/bloc1/` et `TP/bloc2/`, chacun avec `COURS.md`, `PARTIE_1.md`, `PARTIE_2.md` et `cas/CASE_N.md`.
- TP 1 déplacé avec `git mv` (historique conservé) : `TP/CASE_*.md` → `TP/bloc1/cas/`, `TP/PARTIE_*.md` → `TP/bloc1/`.
- Cas du TP 2 déplacés dans `TP/bloc2/cas/`.
- Nouveau `TP/bloc1/COURS.md` : lien du cours + les 9 règles du bloc 1.
- Nouveau `TP/README.md` : sommaire des deux blocs.
- Preuves séparées par bloc : `preuves/etape-*.md` → `preuves/bloc1/`, création de `preuves/bloc2/`.
- `scripts/preuves.sh` écrit maintenant dans `preuves/bloc1/`.
- `README.md` : tableau des fichiers mis à jour avec les nouveaux chemins.

**Commit**
```
refactor(tp): range les TP par bloc et sépare les preuves

- TP 1 déplacé dans TP/bloc1/ (cas dans cas/), TP 2 dans TP/bloc2/
- ajoute TP/README.md (sommaire) et TP/bloc1/COURS.md
- preuves du TP 1 dans preuves/bloc1/, crée preuves/bloc2/
- scripts/preuves.sh et README.md suivent les nouveaux chemins
- ajoute PROMPTS.md (journal des prompts)
```

## Prompt 3 — 11/12/2026
> creait le fichier prompt.md
>
> tu tiendras compte de tt les prompts que je fais depuis l'ajout du tp2, donc les quelques derniers inclues
>
> et tu ajouterais un récapitulatif des changements effectués a chaque fois

**Changements effectués**
- Création de `PROMPTS.md` à la racine (nom demandé par le rendu du TP), avec les prompts du bloc 2 et le récapitulatif des changements de chacun.
- `README.md` : ajout de `PROMPTS.md` dans le tableau des fichiers.

**Commit** : inclus dans le commit du prompt 2 (`refactor(tp): …`).

## Prompt 4 — 11/12/2026
> fait moi les 2 différents commits, dans le cas des commits tu inscris aussi les msg de commit dans le journal de prompt
>
> toujours conventional commit

**Changements effectués**
- Deux commits au format Conventional Commits : un pour le contenu du bloc 2 (prompt 1), un pour la réorganisation (prompts 2 et 3).
- Les messages de commit sont recopiés sous chaque prompt dans ce journal.

**Commit** : ce journal est inclus dans le commit `refactor(tp): …`.

## Prompt 5 — 11/12/2026
> j'ai rempli les réponses des 9 cas, review les avant que je commit stp
>
> vérifie que ça répond bien aux questions et que je cite la bonne règle, et reformule si c'est pas clair

**Changements effectués**
- Relecture des réponses de `TP/bloc2/cas/CASE_1.md` à `CASE_9.md` : réponses aux 4 questions, code corrigé, règle du bloc 2 citée.
- Reformulation des réponses pas assez claires, sans changer le fond.

**Commit** : aucun, fait au prompt suivant.

## Prompt 6 — 11/12/2026
> fait les commits mais sépare les différents fichiers, un commit par cas

**Changements effectués**
- 9 commits, un par fichier `TP/bloc2/cas/CASE_N.md`, avec le titre du cas comme message (Conventional Commits).

**Commits**
```
docs(tp2): Le bulletin de Léa
docs(tp2): Deux réponses, une nuit agitée
docs(tp2): Qui es-tu ? Je te crois sur parole
docs(tp2): Le partenaire nutrition
docs(tp2): Le bouton invisible
docs(tp2): Le tarif qui n'existe pas
docs(tp2): La recherche
docs(tp2): « C'est bon, je l'ai retirée »
docs(tp2): Neuf lignes, combien de failles ?
```

## Prompt 7 — 13/12/2026
> ok, cest quoi la suite du tp ?

**Changements effectués** : aucun, rappel des étapes restantes du bloc 2.

## Prompt 8 — 13/12/2026
> fait le fichier reponse-bloc2.md alors, et reporte y les différents cas

**Changements effectués**
- Création de `REPONSES-BLOC2.md` à la racine : réponses des 9 cas reportées depuis `TP/bloc2/cas/`, rangées au format demandé (problème, ce que l'attaquant peut faire, règle, correction).
- Quelques phrases ajoutées par l'IA pour compléter le format : cas 2 (essais jamais bloqués), cas 4 (lecture des données si la clé fuit), cas 5 (export des clients), cas 6 (API qui enregistre tout, billet à 0 €), cas 7 (texte collé dans le SQL), cas 8 (e-mails et accès à la base).
- `README.md` : ajout de `REPONSES-BLOC2.md` dans le tableau des fichiers.

**Commit**
```
docs(tp2): ajoute les réponses aux études de cas du bloc 2
```

## Prompt 9 — 13/12/2026
> Cest ok, tu peux commit

**Changements effectués** : commit de `REPONSES-BLOC2.md`, `README.md` et `PROMPTS.md`.

**Commit** : celui du prompt 8.

## Prompt 10 — 13/12/2026
> ok pour Argon2id, mais il faut définir les différents rôles avant de codé 
>
> user et admin simplement, des admins peuvent créer des user admin / promouvoir des user en admin

**Changements effectués**
- `DECISIONS.md` : début de la partie bloc 2, étape 1 (rôles `user` et `admin`, tableau des droits, création des admins, choix d'Argon2id). Le cas du livreur reste à trancher.
- Aucun code écrit.

**Commit** : inclus dans le commit du prompt 11.

## Prompt 11 — 13/12/2026
> ah oui, le tp stipule : 
>
> • Client : commande, paie, consulte ses commandes et son profil
> • Livreur : voit les commandes qu'il livre, les marque livrées
> • Admin : voit tout
>
> donc fait cela

**Changements effectués**
- `DECISIONS.md` : trois rôles (`client`, `livreur`, `admin`) à la place de `user` / `admin`, tableau des droits et décisions de l'étape 1.
- `server/utils/password.ts` : hachage Argon2id (natif dans Node, aucune dépendance).
- `server/utils/db.ts` : colonne `role` ajoutée à `users` ; les comptes existants deviennent `client`.
- `server/utils/demoAccounts.ts` : 2 clients, 1 livreur et 1 admin, créés si `DEMO_PASSWORD` est défini.
- `server/routes/v1/users/index.post.ts` : route d'inscription `POST /v1/users`, toujours `client`.
- `openapi.yaml` (1.3.0), `README.md`, `.env.example`, `package.json` (Node ≥ 24.7, `pnpm start` lit `.env`).
- `tests/api.test.mjs` : 3 tests ajoutés, 15 sur 15 passent.
- `preuves/bloc2/etape-1.md` : preuve de l'étape (déplacée ensuite dans `preuves/bloc2/case_1/`).

**Commit**
```
feat(tp2): ajoute les comptes, les rôles et l'inscription
```

## Prompt 12 — 13/12/2026
> donne moi un body json pour tester

**Changements effectués** : aucun, exemple de corps JSON pour tester `POST /v1/users`.

## Prompt 13 — 13/12/2026
> donne les informations de co pour la DB

**Changements effectués** : aucun, rappel du chemin du fichier SQLite.

## Prompt 14 — 13/12/2026
> ok, cest bon
>
> comment on peut définir que la requête viens d'un admin ou non ?

**Changements effectués** : aucun, explication du jeton signé et du contrôle de rôle (étapes 2 à 5).

## Prompt 15 — 13/12/2026
> il n'y a ni admin ni livreur dans la base, comment jexecute la seed ?

**Changements effectués** : aucun, marche à suivre pour créer les comptes de démo (`DEMO_PASSWORD` dans `.env`, puis relancer l'API).

## Prompt 16 — 13/12/2026
> ça devrait etre bon, maintenant donne moi l'url pour la connection ainsi que le body pour la requete

**Changements effectués** : aucun, la route de connexion n'existe pas encore (étape 2). URL et corps prévus donnés en réponse.

## Prompt 17 — 13/12/2026
> commit + Ok pour tout 
> + il y a des preuves a donné pour chaque cas de l'étape 2, j'ai placer la premiere capture dans le dossier bloc2, organise les dans des dossiers sous proofs/case_x/...
>
> creait les différents dossier vide

**Changements effectués**
- Commit de l'étape 1 (message sous le prompt 11).
- `preuves/bloc2/case_1/` à `case_12/` : un dossier par étape de la partie 2. La capture de la table users et la preuve de l'étape 1 sont dans `case_1/`, les autres dossiers sont vides.
- Étape 2 :
  - `server/routes/v1/login.post.ts` : connexion `POST /v1/login`, rend un jeton de 15 minutes.
  - `server/utils/jwt.ts` : signature et vérification du jeton (HS256, bibliothèque `jose`).
  - `server/middleware/2.auth.ts` : jeton obligatoire sur toutes les routes, sauf connexion et inscription. `rate-limit.ts` devient `1.rate-limit.ts` pour passer avant.
  - `server/plugins/check-secrets.ts` : l'API refuse de démarrer sans `JWT_SECRET` valable.
  - `server/utils/password.ts` : vérification du mot de passe.
  - `openapi.yaml` (1.4.0), `DECISIONS.md`, `README.md`, `.env.example` mis à jour. `JWT_SECRET` généré dans `.env` (ignoré par Git).
  - `scripts/` : les scripts du TP 1 envoient maintenant un jeton.
  - `tests/api.test.mjs` : 5 tests ajoutés, tests du TP 1 adaptés, 20 sur 20 passent.

**Commit**
```
feat(tp2): ajoute la connexion et le jeton signé
```

## Prompt 18 — 13/12/2026
> où est la capture que j'ai ajouté pour preuve du cas numéro 1 ? et où sont les dossier que j'ai demandé de créer ?

**Changements effectués** : aucun, rappel de l'emplacement des preuves (`preuves/bloc2/case_N/`).

## Prompt 19 — 13/12/2026
> ok, est ce que le tp demande de le séparer du reste ? 
>
> car sinon pourquoi ne pas le placer sous tp/bloc_x/preuve ?

**Changements effectués** : aucun, explication de l'emplacement des preuves.

## Prompt 20 — 13/12/2026
> ok, cest tout bon, commit et push ça

**Changements effectués**
- Commit de l'étape 2 avec les captures `no_token.png` et `expired.png`, puis push sur `origin/main`.
- `login.png` laissée de côté : le mot de passe du compte admin de démo y est visible.

**Commit** : celui du prompt 17.

## Prompt 21 — 13/12/2026
> j'ai commit la capture, cest un test ce n'est pas grave 
>
> quelle est l'étape 3 ?

**Changements effectués** : aucun, explication de l'étape 3 (jetons modifiés, sans signature ou signés avec une autre clé).

## Prompt 22 — 13/12/2026
> ok, liste les étapes pour faire les 3 tests

**Changements effectués** : aucun, marche à suivre pour les 3 captures de l'étape 3.

## Prompt 23 — 13/12/2026
> tu peux commit

**Changements effectués**
- `preuves/bloc2/case_3/` : les 3 captures, et `preuve.md` avec le jeton envoyé et la réponse pour chaque attaque.
- `tests/api.test.mjs` : 1 test ajouté (rôle modifié, sans signature, autre clé), 21 sur 21 passent.
- `DECISIONS.md` : étape 3. `README.md` : nombre de tests.

**Commit**
```
test(tp2): prouve qu'un jeton falsifié est refusé
```

## Prompt 24 — 13/12/2026
> oui/oui

(Accord pour pousser l'étape 3 et coder l'étape 4 avec les choix proposés.)

**Changements effectués**
- Push de l'étape 3 sur `origin/main`.
- Étape 4 :
  - `server/utils/access.ts` : identité lue dans le jeton, et commandes visibles selon le rôle.
  - Routes des commandes, des paiements et des profils : limitées à ce que l'utilisateur peut voir, 404 sinon. Payer : seulement sa propre commande.
  - Création de commande : le client est celui du jeton, le `userId` envoyé est ignoré.
  - `server/utils/db.ts` et `demoAccounts.ts` : colonne `driver_id`, 10 commandes attribuées au livreur de démo.
  - `openapi.yaml` (1.5.0), `DECISIONS.md`, `README.md` et `scripts/preuves.sh` mis à jour.
  - `tests/api.test.mjs` : 5 tests ajoutés, lectures globales du TP 1 faites avec le compte admin, 26 sur 26 passent.
  - `preuves/bloc2/case_4/preuve.md` : mêmes requêtes avec les deux comptes clients, côte à côte.

**Commit**
```
feat(tp2): limite chaque client à ses commandes
```

## Prompt 25 — 13/12/2026
> cest bon, tu peux commit

**Changements effectués** : commit de l'étape 4, avec les captures `client1.png` et `client2.png` ajoutées à `preuves/bloc2/case_4/preuve.md`.

**Commit** : celui du prompt 24.

## Prompt 26 — 13/12/2026
> push l'étape 4 puis fait l'étape 5: 
> - oui
> - oui

**Changements effectués**
- Push de l'étape 4 sur `origin/main`.
- Étape 5 :
  - `server/utils/routeRules.ts` : tableau « route → rôles autorisés ». `server/middleware/2.auth.ts` l'applique avant chaque requête, une route absente est fermée.
  - Nouvelles routes : `GET /v1/admin/orders`, `POST /v1/admin/users`, `PATCH /v1/admin/users/{id}` et `PATCH /v1/orders/{id}` (marquer livrée).
  - `server/utils/db.ts` : colonne `delivered_at`. `demoAccounts.ts` : second livreur de démo.
  - Positions : un livreur n'envoie que la sienne, un client ne suit que le livreur de sa commande en cours.
  - `server/utils/accounts.ts` et `listOrders.ts` : code partagé entre les routes publiques et admin.
  - `openapi.yaml` (1.6.0), `DECISIONS.md`, `README.md` et `scripts/` mis à jour.
  - `tests/api.test.mjs` : 6 tests ajoutés, 32 sur 32 passent.

**Commit**
```
feat(tp2): réserve les routes selon le rôle
```

## Prompt 27 — 13/12/2026
> ensuite, fait les differentes capture et place les

**Changements effectués**
- `preuves/bloc2/case_5/` : `admin.png`, `client.png`, `sans_jeton.png`, `livraison.png` et `preuve.md`. Images générées à partir de vraies requêtes `curl`.

**Commit** : avec l'étape 5.

## Prompt 28 — 13/12/2026
> oui

(Accord pour commiter et pousser l'étape 5.)

**Changements effectués** : commit de l'étape 5, puis push sur `origin/main`.

**Commit** : celui du prompt 26.

## Prompt 29 — 13/12/2026
> tout à l'air OK
>
> code + capture

**Changements effectués**
- Étape 6 :
  - `server/utils/loginGuard.ts` : compte les échecs de connexion par compte (5) et par adresse IP (20), puis bloque 15 minutes.
  - `server/routes/v1/login.post.ts` : 429 + `Retry-After` pendant le blocage, échecs écrits dans les journaux sans le mot de passe.
  - `openapi.yaml` (1.6.1), `DECISIONS.md` et `README.md` mis à jour.
  - `tests/api.test.mjs` : 4 tests ajoutés, 36 sur 36 passent.
- `preuves/bloc2/case_6/` : `serie_appels.png`, `journaux.png` et `preuve.md`. Images générées à partir de vraies requêtes `curl`.

**Commit**
```
feat(tp2): bloque la connexion après 5 échecs
```

## Prompt 30 — 13/12/2026
> y

(Accord pour commiter et pousser l'étape 6.)

**Changements effectués** : commit de l'étape 6, puis push sur `origin/main`.

**Commit** : celui du prompt 29.

## Prompt 31 — 13/12/2026
> y

(Accord pour coder l'étape 7 avec les choix proposés, captures comprises.)

**Changements effectués**
- Étape 7 :
  - `server/routes/v1/users/[userId].patch.ts` : modifier son propre profil (`displayName`, `phone`, `address`), un `role` envoyé est ignoré.
  - `server/utils/accounts.ts` : le téléphone doit être un numéro, à l'inscription aussi.
  - `server/utils/routeRules.ts` : règle de la nouvelle route.
  - `openapi.yaml` (1.7.0), `README.md` et `DECISIONS.md` (tableau des champs et valeurs par route) mis à jour.
  - `tests/api.test.mjs` : 4 tests ajoutés, 40 sur 40 passent.
- `preuves/bloc2/case_7/` : les 4 requêtes en image et `preuve.md`. Images générées à partir de vraies requêtes `curl`.

**Commit**
```
feat(tp2): vérifie les champs et les valeurs reçus
```

## Prompt 32 — 13/12/2026
> y

(Accord pour commiter et pousser l'étape 7.)

**Changements effectués** : commit de l'étape 7, puis push sur `origin/main`.

**Commit** : celui du prompt 31.

## Prompt 33 — 13/12/2026
> fait les étapes restantes

**Changements effectués**
- Étape 8 : `GET /v1/restaurants?q=` cherche un restaurant par son nom avec une requête préparée. `server/utils/pagination.ts` est partagé avec la liste des commandes.
- Étape 9 : `scripts/cherche-secrets.sh` cherche nos secrets dans tout l'historique Git. Aucune fuite trouvée, hors mot de passe de démo visible dans `case_2/login.png`.
- Étape 10 : jeton partenaire limité à la lecture des commandes d'un restaurant, avec les routes `/v1/admin/partner-tokens` et `GET /v1/restaurants/{id}/orders`.
- Étape 11 : les tests qui rejouent une attaque portent le numéro de la règle du cours, règle 8 ajoutée, tableau des attaques dans `README.md`.
- Étape 12 (bonus) : écran d'autorisation (`/autoriser`), fausse application partenaire (`/partenaire`), routes pour donner et retirer son accord.
- `openapi.yaml` (1.10.0), `README.md` et `DECISIONS.md` mis à jour. 53 tests sur 53 passent.
- `preuves/bloc2/case_8/` à `case_12/` : images et `preuve.md`, générées à partir de vraies requêtes.

**Commits**
```
feat(tp2): ajoute la recherche de restaurants sans injection
feat(tp2): cherche les secrets dans l'historique Git
feat(tp2): ajoute le jeton partenaire en lecture seule
test(tp2): rejoue une attaque par règle du cours
feat(tp2): ajoute l'écran d'autorisation du partenaire
```

## Prompt 34 — 13/12/2026
> c'est fait, fait des commits séparé

**Changements effectués** : un commit par étape (8 à 12), puis push sur `origin/main`.

**Commits** : ceux du prompt 33.

## Prompt 35 — 13/12/2026
> est ce que la structure du rendu est correcte vis a vis de la demande du tp ?

**Changements effectués** : aucun (comparaison du dépôt avec les consignes du sujet).

**Commit** : aucun.

## Prompt 36 — 13/12/2026
> non le prompt doit rester, ce n'est que de la reformulation

**Changements effectués** : aucun, le prompt 5 reste tel quel.

**Commit** : aucun.

## Prompt 37 — 13/12/2026
> commit / push le tout

**Changements effectués**
- `DECISIONS.md` (bloc 2) : nom du groupe dans le titre, et une ligne « Écarté » à chaque étape.
- `preuves/bloc2/case_2/preuve.md` : page qui présente les trois captures.

**Commits**
```
docs(tp2): ajoute les choix écartés et la page de preuve de l'étape 2
docs: met à jour le journal des prompts
```
