# Étape 5 — Un profil sans fuite

### Champs stockés en base pour un utilisateur

```console
sqlite> SELECT name, type FROM pragma_table_info('users')
┌─────────┬─────────────────┬───────────┐
│ (index) │ name            │ type      │
├─────────┼─────────────────┼───────────┤
│ 0       │ 'id'            │ 'INTEGER' │
│ 1       │ 'display_name'  │ 'TEXT'    │
│ 2       │ 'email'         │ 'TEXT'    │
│ 3       │ 'phone'         │ 'TEXT'    │
│ 4       │ 'address'       │ 'TEXT'    │
│ 5       │ 'password_hash' │ 'TEXT'    │
│ 6       │ 'created_at'    │ 'TEXT'    │
└─────────┴─────────────────┴───────────┘
```

```console
sqlite> SELECT * FROM users WHERE id = 7
┌─────────┬────┬──────────────┬─────────────────────┬──────────────┬──────────────────────────┬────────────────────────────────────────────┬────────────────────────────┐
│ (index) │ id │ display_name │ email               │ phone        │ address                  │ password_hash                              │ created_at                 │
├─────────┼────┼──────────────┼─────────────────────┼──────────────┼──────────────────────────┼────────────────────────────────────────────┼────────────────────────────┤
│ 0       │ 7  │ 'Emma H.'    │ 'user7@example.com' │ '0610000259' │ '7 rue de la Paix, Lyon' │ '$argon2id$v=19$m=65536,t=3,p=4$fakehash7' │ '2025-01-08T00:00:00.000Z' │
└─────────┴────┴──────────────┴─────────────────────┴──────────────┴──────────────────────────┴────────────────────────────────────────────┴────────────────────────────┘
```

### Ce que renvoie l'API : seulement id, displayName, memberSince

```console
$ curl http://localhost:3000/v1/users/7
HTTP/1.1 200 OK
RateLimit-Remaining: 79
content-type: application/json

{
  "id": 7,
  "displayName": "Emma H.",
  "memberSince": "2025-01-08T00:00:00.000Z"
}
```

Aucune autre route ne renvoie d'utilisateur : les commandes ne contiennent que `userId`.

