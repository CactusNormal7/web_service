# Étape 1 — Des comptes et des rôles

Le tableau rôles / droits est dans `DECISIONS.md` (bloc 2, étape 1).

### Capture de la table users

![Table users](table-users.png)

### Inscription en demandant le rôle admin : le compte créé est `client`, sans mot de passe dans la réponse

```console
$ curl -i -X POST http://localhost:3000/v1/users -H 'Content-Type: application/json' -d '{"displayName":"Hugo P.","email":"hugo@example.com","phone":"0611223344","address":"3 rue du Test, Lyon","password":"un-mot-de-passe-long","role":"admin"}'
HTTP/1.1 201 Created
RateLimit-Limit: 100
RateLimit-Remaining: 98
Location: /v1/users/205
content-type: application/json

{"id":205,"displayName":"Hugo P.","email":"hugo@example.com","role":"client","memberSince":"2026-12-13T20:04:55.498Z"}

```

### Table users : les 4 comptes de démo et le compte inscrit, aucun mot de passe lisible

```console
sqlite> SELECT id, email, role, password_hash FROM users WHERE email LIKE '%@miamzy.test' OR email = 'hugo@example.com'
┌─────────┬─────┬───────────────────────┬───────────┬─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ (index) │ id  │ email                 │ role      │ password_hash                                                                                       │
├─────────┼─────┼───────────────────────┼───────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 0       │ 201 │ 'client1@miamzy.test' │ 'client'  │ '$argon2id$v=19$m=19456,t=2,p=1$3VdN0xdPZg2x9bs4nGm2ZQ$aJpXvwJW5HvnmLoMVKoa7P9C9jV8n5Xp7EWIyDchbMQ' │
│ 1       │ 202 │ 'client2@miamzy.test' │ 'client'  │ '$argon2id$v=19$m=19456,t=2,p=1$bduNEXgGRE5FbwbNcY9oCA$pCp+cALBMTc1sTviVPesWnwYud/AfwqIr1HskrzFWDE' │
│ 2       │ 203 │ 'livreur@miamzy.test' │ 'livreur' │ '$argon2id$v=19$m=19456,t=2,p=1$OMQb//hFo0+JtooqVDVaDQ$yX/iPTzg8SWBz/e0CBJPOxUF/WFzFdsMFt9Vr9BmwRo' │
│ 3       │ 204 │ 'admin@miamzy.test'   │ 'admin'   │ '$argon2id$v=19$m=19456,t=2,p=1$VYHSCxyO1R7hhmKLSi2dOQ$+3NPUfA+23yT8ZBiF9x6v4rJCrw4X+Nxv80ADQSvb08' │
│ 4       │ 205 │ 'hugo@example.com'    │ 'client'  │ '$argon2id$v=19$m=19456,t=2,p=1$pARuA4nkItKRZ2hWhy6RGA$bnljPrM0qoJJLuLe3Xir78ptQYYZ5+qIUF2+zBLcvhw' │
└─────────┴─────┴───────────────────────┴───────────┴─────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
