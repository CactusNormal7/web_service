# Étape 2 — Des erreurs qui disent la vérité

Trois erreurs différentes, une seule forme (Problem Details, RFC 9457) : `type`, `title`, `status`, `detail`, `instance`.

### Commande inexistante → 404

```console
$ curl http://localhost:3000/v1/orders/999999
HTTP/1.1 404 Not Found
RateLimit-Remaining: 93
Content-Type: application/problem+json

{
  "type": "/problems/not-found",
  "title": "Ressource introuvable",
  "status": 404,
  "detail": "La commande 999999 n'existe pas.",
  "instance": "/v1/orders/999999"
}
```

### Panier vide → 422 avec un message utile

```console
$ curl -X POST http://localhost:3000/v1/restaurants/1/orders -H 'Content-Type: application/json' -d '{"userId":1,"items":[]}'
HTTP/1.1 422 Unprocessable Entity
RateLimit-Remaining: 92
Content-Type: application/problem+json

{
  "type": "/problems/validation-error",
  "title": "Requête refusée",
  "status": 422,
  "detail": "Le panier est vide : ajoutez au moins un plat dans « items ».",
  "instance": "/v1/restaurants/1/orders"
}
```

### JSON illisible → 400 (jamais 500)

```console
$ curl -X POST http://localhost:3000/v1/restaurants/1/orders -H 'Content-Type: application/json' -d '{"userId":1,"items":['
HTTP/1.1 400 Bad Request
RateLimit-Remaining: 91
Content-Type: application/problem+json

{
  "type": "/problems/bad-request",
  "title": "Requête invalide",
  "status": 400,
  "detail": "Le corps de la requête n'est pas un JSON valide.",
  "instance": "/v1/restaurants/1/orders"
}
```

