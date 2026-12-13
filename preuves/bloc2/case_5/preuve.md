# Étape 5 — Des routes réservées

Images générées à partir de vraies requêtes `curl`, sur une copie de la base (port 3977). Les réponses longues sont résumées.

Les rôles autorisés pour chaque route sont dans `server/utils/routeRules.ts`. Les tests automatiques sont dans `tests/api.test.mjs`.

## La route admin `GET /v1/admin/orders`

### Appelée par un admin → 200, commandes de tous les clients

![Admin : 200](admin.png)

### Appelée par un client → 403

![Client : 403](client.png)

### Appelée sans jeton → 401

![Sans jeton : 401](sans_jeton.png)

## Marquer une commande « livrée » : client → 403, livreur → 200

![Livraison : 403 puis 200](livraison.png)
