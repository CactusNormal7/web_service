# Journal des décisions

Une ligne = une décision + son « parce que ».

## Étape 0 — Choisir et décrire
- **Stack : Nuxt 4 (serveur Nitro / h3) + TypeScript**, parce que le projet était déjà initialisé avec et que Nitro gère routes par fichier, middlewares et build de prod sans dépendance en plus.
- **Base : SQLite via `node:sqlite`** (natif dans Node), parce qu'il n'y a rien à installer pour la démo, que les requêtes sont en SQL classique (`LIMIT`, index, contrainte `UNIQUE`) et qu'on passerait à PostgreSQL sans changer la logique.
- **Contrat : `openapi.yaml` (OpenAPI 3.1) écrit et commité avant le code**, parce que front et back doivent se mettre d'accord sur les formats avant de coder (cas 8).
- **Prix en centimes entiers (`…Cents`) + `currency: "EUR"`**, parce qu'un flottant arrondit mal l'argent et que l'unité est écrite dans le nom du champ.
- **Dates en ISO 8601 UTC**, parce que c'est lisible, triable et compris par `new Date()` partout (pas de timestamp Unix ambigu, cas 8).
- **Erreurs en Problem Details (RFC 9457)**, parce que c'est un standard : une seule forme d'erreur, lisible par n'importe quel client.
- **Routes** : `GET /v1/orders`, `GET /v1/orders/{id}`, `POST /v1/restaurants/{id}/orders`, `POST /v1/orders/{id}/payments`, `GET /v1/users/{id}`, parce que ce sont des noms au pluriel avec l'action dans le verbe, et qu'une commande appartient à un restaurant.
- **Le paiement est une ressource (`/payments`) créée en POST**, parce que payer crée quelque chose (un débit), ce n'est pas une modification de la commande.
