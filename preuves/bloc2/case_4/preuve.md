# Étape 4 — Chacun ses commandes

Deux comptes clients envoient les mêmes requêtes, chacun avec son jeton. Réponses réelles de l'API.

- **Client 1** : `client1@miamzy.test`, id 203, commande 5003
- **Client 2** : `client2@miamzy.test`, id 204, commande 5004

| Requête | Client 1 | Client 2 |
|---|---|---|
| `GET /v1/orders` | **200** : 1 élément(s), `userId` : 203 | **200** : 1 élément(s), `userId` : 204 |
| `GET /v1/orders/5003` | **200** : commande 5003, `userId` : 203 | **404** « La commande 5003 n'existe pas. » |
| `GET /v1/orders/5004` | **404** « La commande 5004 n'existe pas. » | **200** : commande 5004, `userId` : 204 |
| `GET /v1/orders/5003/payments` | **200** : 0 élément(s) | **404** « La commande 5003 n'existe pas. » |
| `GET /v1/users/203` | **200** : Client Un | **404** « L'utilisateur 203 n'existe pas. » |
| `GET /v1/users/204` | **404** « L'utilisateur 204 n'existe pas. » | **200** : Client Deux |
| `GET /v1/orders/999999` | **404** « La commande 999999 n'existe pas. » | **404** « La commande 999999 n'existe pas. » |
| `POST /v1/orders/5003/payments` | **201** : paiement de 2290 centimes | **404** « La commande 5003 n'existe pas. » |

La commande d'un autre (404) donne la même réponse qu'une commande qui n'existe pas (999999).

### Captures : la même requête `GET /v1/orders/5003`

Client 1, propriétaire de la commande → 200

![Client 1 : 200](client1.png)

Client 2 → 404

![Client 2 : 404](client2.png)

### Livreur et admin

| Requête | Livreur | Admin |
|---|---|---|
| `GET /v1/orders?limit=100` | **200** : 10 élément(s), `userId` : 126, 72, 19, 74 | **200** : 100 élément(s), `userId` : 204, 203, 1, 126 |
| `GET /v1/orders/5003` | **404** « La commande 5003 n'existe pas. » | **200** : commande 5003, `userId` : 203 |
| `GET /v1/users/203` | **404** « L'utilisateur 203 n'existe pas. » | **200** : Client Un |
| `POST /v1/orders/5004/payments` | **404** « La commande 5004 n'existe pas. » | **403** « Seul le client qui a passé la commande peut la payer. » |

Les tests automatiques de ces cas sont dans `tests/api.test.mjs`.
