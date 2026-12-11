# Étape 7 — Une évolution sans casse

Contrat passé en 1.1.0 (openapi.yaml) : ajouts uniquement, rien de renommé ni supprimé.

### Sans code promo : même requête et mêmes champs qu'avant (+ nouveaux champs)

```console
$ curl -X POST http://localhost:3000/v1/restaurants/1/orders -H 'Content-Type: application/json' -d '{"userId":1,"items":[{"dishId":1,"quantity":2}]}'
HTTP/1.1 201 Created
RateLimit-Remaining: 78
Location: /v1/orders/5004
content-type: application/json

{
  "id": 5004,
  "restaurantId": 1,
  "userId": 1,
  "status": "pending",
  "items": [
    {
      "dishId": 1,
      "name": "Menu midi",
      "unitPriceCents": 2290,
      "quantity": 2
    }
  ],
  "totalCents": 4580,
  "currency": "EUR",
  "createdAt": "2026-12-10T08:46:16.399Z",
  "subtotalCents": 4580,
  "discountCents": 0,
  "promoCode": null
}
```

### Avec code promo BIENVENUE10 (-10 %, appliqué une seule fois)

```console
$ curl -X POST http://localhost:3000/v1/restaurants/1/orders -H 'Content-Type: application/json' -d '{"userId":1,"items":[{"dishId":1,"quantity":2}],"promoCode":"BIENVENUE10"}'
HTTP/1.1 201 Created
RateLimit-Remaining: 77
Location: /v1/orders/5005
content-type: application/json

{
  "id": 5005,
  "restaurantId": 1,
  "userId": 1,
  "status": "pending",
  "items": [
    {
      "dishId": 1,
      "name": "Menu midi",
      "unitPriceCents": 2290,
      "quantity": 2
    }
  ],
  "totalCents": 4122,
  "currency": "EUR",
  "createdAt": "2026-12-10T08:46:16.489Z",
  "subtotalCents": 4580,
  "discountCents": 458,
  "promoCode": "BIENVENUE10"
}
```

### Code expiré → 422

```console
$ curl -X POST http://localhost:3000/v1/restaurants/1/orders -H 'Content-Type: application/json' -d '{"userId":1,"items":[{"dishId":1,"quantity":2}],"promoCode":"NOEL2025"}'
HTTP/1.1 422 Unprocessable Entity
RateLimit-Remaining: 76
Content-Type: application/problem+json

{
  "type": "/problems/validation-error",
  "title": "Requête refusée",
  "status": 422,
  "detail": "Le code promo « NOEL2025 » n'existe pas ou n'est plus valable.",
  "instance": "/v1/restaurants/1/orders"
}
```

