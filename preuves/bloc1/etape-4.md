# Étape 4 — Un paiement qu'on peut rejouer

Le même paiement envoyé 3 fois avec la même clé (réseau qui coupe, appli qui réessaie).

### Essai 1

```console
$ curl -X POST http://localhost:3000/v1/orders/5002/payments -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
HTTP/1.1 201 Created
RateLimit-Remaining: 85
content-type: application/json

{
  "id": 3511,
  "orderId": 5002,
  "amountCents": 2200,
  "currency": "EUR",
  "status": "succeeded",
  "createdAt": "2026-12-10T08:46:15.545Z"
}
```

### Essai 2 (même clé)

```console
$ curl -X POST http://localhost:3000/v1/orders/5002/payments -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
HTTP/1.1 201 Created
RateLimit-Remaining: 84
Idempotent-Replayed: true
content-type: application/json

{
  "id": 3511,
  "orderId": 5002,
  "amountCents": 2200,
  "currency": "EUR",
  "status": "succeeded",
  "createdAt": "2026-12-10T08:46:15.545Z"
}
```

### Essai 3 (même clé)

```console
$ curl -X POST http://localhost:3000/v1/orders/5002/payments -H 'Idempotency-Key: 3b7e9c1d-paiement-5002'
HTTP/1.1 201 Created
RateLimit-Remaining: 83
Idempotent-Replayed: true
content-type: application/json

{
  "id": 3511,
  "orderId": 5002,
  "amountCents": 2200,
  "currency": "EUR",
  "status": "succeeded",
  "createdAt": "2026-12-10T08:46:15.545Z"
}
```

→ Les trois réponses sont identiques (même `id`, même `createdAt`), les rejeux portent `Idempotent-Replayed: true`.

### Une autre clé (autre commande) → nouveau paiement

```console
$ curl -X POST http://localhost:3000/v1/orders/5003/payments -H 'Idempotency-Key: 8d2f4a6b-paiement-5003'
HTTP/1.1 201 Created
RateLimit-Remaining: 82
content-type: application/json

{
  "id": 3512,
  "orderId": 5003,
  "amountCents": 3200,
  "currency": "EUR",
  "status": "succeeded",
  "createdAt": "2026-12-10T08:46:15.809Z"
}
```

### Une autre clé sur la commande déjà payée → 409 (une commande ne se paie qu'une fois)

```console
$ curl -X POST http://localhost:3000/v1/orders/5002/payments -H 'Idempotency-Key: 0000aaaa-nouvel-essai'
HTTP/1.1 409 Conflict
RateLimit-Remaining: 81
Content-Type: application/problem+json

{
  "type": "/problems/conflict",
  "title": "Conflit",
  "status": 409,
  "detail": "La commande 5002 est déjà payée.",
  "instance": "/v1/orders/5002/payments"
}
```

### Sans clé → refusé avec un message clair

```console
$ curl -X POST http://localhost:3000/v1/orders/5003/payments
HTTP/1.1 400 Bad Request
RateLimit-Remaining: 80
Content-Type: application/problem+json

{
  "type": "/problems/bad-request",
  "title": "Requête invalide",
  "status": 400,
  "detail": "L'en-tête « Idempotency-Key » est obligatoire pour payer : générez une clé unique (UUID) et renvoyez la même à chaque nouvel essai.",
  "instance": "/v1/orders/5003/payments"
}
```

### Table payments : un seul paiement pour la commande 5002

```console
sqlite> SELECT id, order_id, amount_cents, idempotency_key, created_at FROM payments WHERE order_id IN (5002, 5003)
┌─────────┬──────┬──────────┬──────────────┬──────────────────────────┬────────────────────────────┐
│ (index) │ id   │ order_id │ amount_cents │ idempotency_key          │ created_at                 │
├─────────┼──────┼──────────┼──────────────┼──────────────────────────┼────────────────────────────┤
│ 0       │ 3511 │ 5002     │ 2200         │ '3b7e9c1d-paiement-5002' │ '2026-12-10T08:46:15.545Z' │
│ 1       │ 3512 │ 5003     │ 3200         │ '8d2f4a6b-paiement-5003' │ '2026-12-10T08:46:15.809Z' │
└─────────┴──────┴──────────┴──────────────┴──────────────────────────┴────────────────────────────┘
```

