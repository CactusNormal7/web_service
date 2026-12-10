# Étape 1 — Les cinq routes qui marchent

Base de démo : 25 restaurants, 200 utilisateurs, 5 000 commandes.

```console
sqlite> SELECT (SELECT COUNT(*) FROM restaurants) AS restaurants, (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM orders) AS orders
┌─────────┬─────────────┬───────┬────────┐
│ (index) │ restaurants │ users │ orders │
├─────────┼─────────────┼───────┼────────┤
│ 0       │ 25          │ 200   │ 5000   │
└─────────┴─────────────┴───────┴────────┘
```

### 1. Lister les commandes (GET /v1/orders)

```console
$ curl http://localhost:3000/v1/orders?limit=2
HTTP/1.1 200 OK
RateLimit-Remaining: 98
content-type: application/json

{
  "data": [
    {
      "id": 5000,
      "restaurantId": 9,
      "userId": 126,
      "status": "paid",
      "items": [
        {
          "dishId": 71,
          "name": "Spécialité",
          "unitPriceCents": 900,
          "quantity": 2
        }
      ],
      "totalCents": 1800,
      "currency": "EUR",
      "createdAt": "2026-11-26T19:20:00.000Z",
      "subtotalCents": 1800,
      "discountCents": 0,
      "promoCode": null
    },
    {
      "id": 4999,
      "restaurantId": 7,
      "userId": 46,
      "status": "pending",
      "items": [
        {
          "dishId": 52,
          "name": "Dessert",
          "unitPriceCents": 1200,
          "quantity": 1
        },
        {
          "dishId": 50,
          "name": "Plat du jour",
          "unitPriceCents": 1790,
          "quantity": 3
        }
      ],
      "totalCents": 6570,
      "currency": "EUR",
      "createdAt": "2026-11-26T18:55:00.000Z",
      "subtotalCents": 6570,
      "discountCents": 0,
      "promoCode": null
    }
  ],
  "page": {
    "limit": 2,
    "nextCursor": "NDk5OQ"
  }
}
```

### 2. Voir une commande (GET /v1/orders/42)

```console
$ curl http://localhost:3000/v1/orders/42
HTTP/1.1 200 OK
RateLimit-Remaining: 97
content-type: application/json

{
  "id": 42,
  "restaurantId": 17,
  "userId": 45,
  "status": "pending",
  "items": [
    {
      "dishId": 129,
      "name": "Menu midi",
      "unitPriceCents": 2400,
      "quantity": 2
    },
    {
      "dishId": 130,
      "name": "Plat du jour",
      "unitPriceCents": 1490,
      "quantity": 1
    }
  ],
  "totalCents": 6290,
  "currency": "EUR",
  "createdAt": "2026-09-01T17:30:00.000Z",
  "subtotalCents": 6290,
  "discountCents": 0,
  "promoCode": null
}
```

### 3. Créer une commande dans un restaurant → 201 + Location

```console
$ curl -X POST http://localhost:3000/v1/restaurants/3/orders -H 'Content-Type: application/json' -d '{"userId":7,"items":[{"dishId":17,"quantity":2},{"dishId":20,"quantity":1}]}'
HTTP/1.1 201 Created
RateLimit-Remaining: 96
Location: /v1/orders/5001
content-type: application/json

{
  "id": 5001,
  "restaurantId": 3,
  "userId": 7,
  "status": "pending",
  "items": [
    {
      "dishId": 17,
      "name": "Menu midi",
      "unitPriceCents": 1550,
      "quantity": 2
    },
    {
      "dishId": 20,
      "name": "Dessert",
      "unitPriceCents": 1990,
      "quantity": 1
    }
  ],
  "totalCents": 5090,
  "currency": "EUR",
  "createdAt": "2026-12-10T08:46:14.668Z",
  "subtotalCents": 5090,
  "discountCents": 0,
  "promoCode": null
}
```

### 4. Payer la commande créée → 201

```console
$ curl -X POST http://localhost:3000/v1/orders/5001/payments -H 'Idempotency-Key: 6f1c2e0a-etape1'
HTTP/1.1 201 Created
RateLimit-Remaining: 95
content-type: application/json

{
  "id": 3510,
  "orderId": 5001,
  "amountCents": 5090,
  "currency": "EUR",
  "status": "succeeded",
  "createdAt": "2026-12-10T08:46:14.757Z"
}
```

### 5. Voir un profil utilisateur (GET /v1/users/7)

```console
$ curl http://localhost:3000/v1/users/7
HTTP/1.1 200 OK
RateLimit-Remaining: 94
content-type: application/json

{
  "id": 7,
  "displayName": "Emma H.",
  "memberSince": "2025-01-08T00:00:00.000Z"
}
```

