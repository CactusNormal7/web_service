# Étape 6 — Un compteur à l'entrée

Limite : 100 requêtes / 60 s par client. Boucle : `scripts/rate-limit-loop.sh`.

```console
$ scripts/rate-limit-loop.sh http://localhost:3000/v1/orders/1 client-a
 100 200
 100 429
```

### Réponse quand la limite est dépassée : 429 + Retry-After

```console
$ curl -H 'X-Api-Key: client-a' http://localhost:3000/v1/orders/1
HTTP/1.1 429 Too Many Requests
RateLimit-Remaining: 0
Retry-After: 60
Content-Type: application/problem+json

{
  "type": "/problems/rate-limited",
  "title": "Trop de requêtes",
  "status": 429,
  "detail": "Limite de 100 requêtes par 60 s atteinte pour ce client. Réessayez dans 60 s.",
  "instance": "/v1/orders/1"
}
```

### Un deuxième client n'est pas bloqué

```console
$ curl -H 'X-Api-Key: client-b' http://localhost:3000/v1/orders/1
HTTP/1.1 200 OK
RateLimit-Remaining: 99
content-type: application/json

{
  "id": 1,
  "restaurantId": 11,
  "userId": 130,
  "status": "paid",
  "items": [
    {
      "dishId": 84,
      "name": "Dessert",
      "unitPriceCents": 2550,
      "quantity": 3
    },
    {
      "dishId": 81,
      "name": "Menu midi",
      "unitPriceCents": 650,
      "quantity": 2
    }
  ],
  "totalCents": 8950,
  "currency": "EUR",
  "createdAt": "2026-09-01T00:25:00.000Z",
  "subtotalCents": 8950,
  "discountCents": 0,
  "promoCode": null
}
```

Une requête refusée ne touche pas la base : le contrôle est dans `server/middleware/1.rate-limit.ts`, exécuté avant les routes.
Fonctionnement avec 3 serveurs : voir DECISIONS.md (étape 6).

