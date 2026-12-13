# Miamzy API — TP Web services

API de livraison de repas (TP « Diagnostiquer, puis construire », partie 2).

| Fichier | Contenu |
|---|---|
| `TP/` | Consignes, résumés de cours et études de cas, rangés par bloc (voir `TP/README.md`) |
| `openapi.yaml` | Contrat de l'API (OpenAPI 3.1), écrit avant le code |
| `DECISIONS.md` | Journal des décisions, étape par étape |
| `REPONSES.md` | Réponses aux 10 études de cas du bloc 1 |
| `REPONSES-BLOC2.md` | Réponses aux 9 études de cas du bloc 2 |
| `PROMPTS.md` | Journal des prompts envoyés à l'IA, avec les changements effectués |
| `preuves/bloc1/` | Preuves du TP 1 (étapes 1 à 8 + bonus) |
| `preuves/bloc2/case_N/` | Preuves du TP 2, un dossier par étape |
| `tests/api.test.mjs` | Tests automatisés |

## Stack

Nuxt 4 (serveur Nitro) + TypeScript, base SQLite via `node:sqlite` (natif dans Node, rien à installer).

## Lancer l'API

Prérequis : Node ≥ 24.7 (Argon2id natif) et pnpm.

```bash
pnpm install
pnpm dev                 # http://localhost:3000/v1 (rechargement à chaud)
# ou en mode prod :
pnpm build && pnpm start
```

Au premier démarrage, la base `.data/db.sqlite` est créée et remplie (25 restaurants, 200 utilisateurs, 5 000 commandes).
Pour repartir de zéro : `rm -rf .data`.

### Configuration et comptes de démo

À faire avant le premier lancement : sans `JWT_SECRET` (32 caractères minimum), l'API refuse de démarrer.

```bash
cp .env.example .env
openssl rand -hex 32     # valeur à mettre dans JWT_SECRET
                         # puis choisir une valeur pour DEMO_PASSWORD
```

Au démarrage suivant, 5 comptes sont créés avec ce mot de passe : `client1@miamzy.test`, `client2@miamzy.test`, `livreur@miamzy.test`, `livreur2@miamzy.test` et `admin@miamzy.test`.
Sans `DEMO_PASSWORD`, ils ne sont pas créés.

Variables d'environnement : `JWT_SECRET` (obligatoire), puis facultatives : `JWT_TTL_S` (900, maximum 900), `DEMO_PASSWORD`, `DB_PATH`, `PORT`, `RATE_LIMIT_MAX` (100), `RATE_LIMIT_WINDOW_S` (60), `DRIVER_RATE_MAX` (3), `DRIVER_RATE_WINDOW_S` (5).

## Routes

Toutes les routes demandent l'en-tête `Authorization: Bearer <jeton>`, sauf la connexion, l'inscription et l'échange du code partenaire.
Les rôles autorisés pour chaque route sont dans `server/utils/routeRules.ts` : une route absente de cette liste est fermée.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/v1/orders?limit=&cursor=` | Lister ses commandes (livreur : celles qu'il livre, admin : toutes), 20 par défaut, 100 max |
| GET | `/v1/orders/{id}` | Voir une commande |
| GET | `/v1/restaurants?q=` | Chercher un restaurant par son nom |
| POST | `/v1/restaurants/{id}/orders` | Créer une commande (`promoCode` facultatif) → 201 |
| POST | `/v1/orders/{id}/payments` | Payer (en-tête `Idempotency-Key` obligatoire) → 201 |
| GET | `/v1/orders/{id}/payments` | Paiements d'une commande |
| POST | `/v1/login` | Se connecter → jeton de 15 minutes (bloqué 15 minutes après 5 échecs) |
| POST | `/v1/users` | S'inscrire (rôle `client`) → 201 |
| GET | `/v1/users/{id}` | Son profil (admin : tous) |
| PATCH | `/v1/users/{id}` | Modifier son profil (`displayName`, `phone`, `address`) |
| PATCH | `/v1/orders/{id}` | Livreur : marquer livrée (`{"status": "delivered"}`) |
| GET | `/v1/admin/orders` | Admin : toutes les commandes |
| POST | `/v1/admin/users` | Admin : créer un compte admin ou livreur |
| PATCH | `/v1/admin/users/{id}` | Admin : promouvoir un compte (`{"role": "admin"}`) |
| GET | `/v1/restaurants/{id}/orders` | Admin ou partenaire : les commandes d'un restaurant |
| GET / POST | `/v1/admin/partner-tokens` | Admin : voir et donner les accès partenaires (`{"partner", "restaurantId"}`) |
| DELETE | `/v1/admin/partner-tokens/{id}` | Admin : retirer un accès |
| GET / POST | `/v1/authorizations` | Bonus : voir ses accords, donner son accord à un partenaire |
| DELETE | `/v1/authorizations/{id}` | Bonus : retirer son accord |
| GET | `/v1/partner-apps/{id}` | Bonus : nom d'une application partenaire |
| POST | `/v1/partner-token` | Bonus : échanger le code contre un jeton limité |
| PUT / GET | `/v1/drivers/{id}/position` | Bonus : position du livreur (`id` de son compte) |

Prix en centimes d'euro (`totalCents`), dates en ISO 8601 UTC, erreurs en Problem Details (RFC 9457). Détails dans `openapi.yaml`.

Exemple :

```bash
# 1. Se connecter et copier accessToken
curl -X POST http://localhost:3000/v1/login \
  -H 'Content-Type: application/json' \
  -d '{"email": "client1@miamzy.test", "password": "<DEMO_PASSWORD>"}'
export TOKEN=<accessToken>

# 2. Appeler l'API avec le jeton
curl -X POST http://localhost:3000/v1/restaurants/1/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"items": [{"dishId": 1, "quantity": 2}], "promoCode": "BIENVENUE10"}'

curl -X POST http://localhost:3000/v1/orders/5001/payments \
  -H "Authorization: Bearer $TOKEN" -H 'Idempotency-Key: 3b7e9c1d-0001'
```

### Démo de l'écran d'autorisation (bonus)

API lancée, ouvrir `http://localhost:3000/partenaire` : StatMiam est une fausse application partenaire. Se connecter avec `client1@miamzy.test`, puis refuser ou autoriser.

## Lancer les tests

```bash
pnpm test
```

Cette seule commande build l'API, la démarre sur une base neuve (dossier temporaire) et lance les 53 tests, ceux du TP 1 compris. Rien à préparer : les comptes de test, la clé de signature et les jetons sont créés au lancement, sans toucher à `.env` ni à `.data/`.

### Les attaques rejouées

Chaque test vérifie le code de refus et, quand l'attaque veut écrire, que rien n'a changé en base. Dans la sortie, ils commencent par `[règle N]`, le numéro de la règle du cours.

| Règle | Attaque | Réponse |
|---|---|---|
| 1 — Connecté ne veut pas dire autorisé | Lire ou payer la commande d'un autre client | 404 |
| 2 — Ne jamais laisser essayer à l'infini | Essayer des mots de passe en boucle, en parallèle, sur plusieurs comptes | 429 |
| 3 — Un jeton se vérifie à chaque requête | Jeton absent, expiré, sans signature, ou avec le rôle modifié | 401 |
| 4 — On délègue un accès limité | Écrire avec un jeton partenaire, lire un autre restaurant, utiliser un accès retiré, rejouer un code d'autorisation | 403, 404, 401, 400 |
| 5 — L'API décide | Appeler une route admin en client, écrire l'adresse autrement | 403, 401 |
| 6 — L'API vérifie | Envoyer `role: admin`, son propre prix, une quantité négative | ignoré, 422 |
| 7 — Une donnée n'est jamais du code | `' OR '1'='1`, `UNION`, `DROP TABLE` dans la recherche | 0 résultat |
| 8 — Un secret dans le code n'en est plus un | Jeton signé avec une clé devinable, API lancée sans clé | 401, refus de démarrer |

## Regénérer les preuves

`rate-limit-loop.sh` lit le jeton dans la variable `TOKEN`.

```bash
pnpm build && scripts/preuves.sh       # preuves/bloc1/etape-1 à 7 + bonus
scripts/cherche-secrets.sh             # cherche nos secrets dans tout l'historique Git
scripts/rate-limit-loop.sh             # boucle de 200 requêtes (API lancée sur :3000)
node --env-file=.env scripts/drivers-demo.mjs  # démo des 2 livreurs (API lancée sur :3000)
```
