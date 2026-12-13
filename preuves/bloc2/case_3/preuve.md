# Étape 3 — Un jeton qu'on ne peut pas modifier

On part du jeton d'un client et on essaie de devenir `admin`. Requêtes rejouées sur une base et une clé temporaires, pour montrer le jeton envoyé à chaque fois.

La vérification est dans `server/utils/jwt.ts` (`jwtVerify`). Le test automatique est dans `tests/api.test.mjs`.

### Jeton d'origine, pour comparer → 200

```console
en-tête   : {"alg":"HS256","typ":"JWT"}
contenu   : {"role":"client","sub":"201","iat":1797196673,"exp":1797197573}
signature : KiYW6rmQhHSzBqBWsKIgnWJgWKbeDObkzEj6JuCIb80

$ curl 'http://localhost:3000/v1/orders?limit=1' -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiY2xpZW50Iiwic3ViIjoiMjAxIiwiaWF0IjoxNzk3MTk2NjczLCJleHAiOjE3OTcxOTc1NzN9.KiYW6rmQhHSzBqBWsKIgnWJgWKbeDObkzEj6JuCIb80'
HTTP/1.1 200 OK

(1 commande reçue)
```

### 1. Rôle modifié à la main, signature d'origine → 401

```console
en-tête   : {"alg":"HS256","typ":"JWT"}
contenu   : {"role":"admin","sub":"201","iat":1797196673,"exp":1797197573}
signature : KiYW6rmQhHSzBqBWsKIgnWJgWKbeDObkzEj6JuCIb80

$ curl 'http://localhost:3000/v1/orders?limit=1' -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYWRtaW4iLCJzdWIiOiIyMDEiLCJpYXQiOjE3OTcxOTY2NzMsImV4cCI6MTc5NzE5NzU3M30.KiYW6rmQhHSzBqBWsKIgnWJgWKbeDObkzEj6JuCIb80'
HTTP/1.1 401 Unauthorized

{"type":"/problems/unauthorized","title":"Non authentifié","status":401,"detail":"Le jeton est invalide ou expiré, reconnectez-vous.","instance":"/v1/orders"}
```

![1. Rôle modifié à la main, signature d'origine → 401](role_modifie.png)

### 2. Jeton sans signature (`alg: none`) → 401

```console
en-tête   : {"alg":"none","typ":"JWT"}
contenu   : {"role":"admin","sub":"201","iat":1797196673,"exp":1797197573}
signature : (vide)

$ curl 'http://localhost:3000/v1/orders?limit=1' -H 'Authorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJyb2xlIjoiYWRtaW4iLCJzdWIiOiIyMDEiLCJpYXQiOjE3OTcxOTY2NzMsImV4cCI6MTc5NzE5NzU3M30.'
HTTP/1.1 401 Unauthorized

{"type":"/problems/unauthorized","title":"Non authentifié","status":401,"detail":"Le jeton est invalide ou expiré, reconnectez-vous.","instance":"/v1/orders"}
```

![2. Jeton sans signature (alg: none) → 401](sans_signature.png)

### 3. Jeton signé avec une autre clé → 401

```console
en-tête   : {"alg":"HS256","typ":"JWT"}
contenu   : {"role":"admin","sub":"201","iat":1797196673,"exp":1797197573}
signature : 2ZErlA_BVH3xbE7ThtpvZ71FwmmmHdftkP-vNtFbDLg

$ curl 'http://localhost:3000/v1/orders?limit=1' -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYWRtaW4iLCJzdWIiOiIyMDEiLCJpYXQiOjE3OTcxOTY2NzMsImV4cCI6MTc5NzE5NzU3M30.2ZErlA_BVH3xbE7ThtpvZ71FwmmmHdftkP-vNtFbDLg'
HTTP/1.1 401 Unauthorized

{"type":"/problems/unauthorized","title":"Non authentifié","status":401,"detail":"Le jeton est invalide ou expiré, reconnectez-vous.","instance":"/v1/orders"}
```

![3. Jeton signé avec une autre clé → 401](autre_cle.png)
