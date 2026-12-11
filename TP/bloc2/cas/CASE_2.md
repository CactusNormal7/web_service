# CAS 2 — Deux réponses, une nuit agitée

> Boutique en ligne (12 min). Voici deux échanges avec la route de connexion d'une boutique, et un extrait des journaux du serveur.

```http
POST /v1/login
{ "email": "paul@mail.fr", "password": "azerty" }

HTTP/1.1 401
{ "error": "Mot de passe incorrect pour ce compte" }

POST /v1/login
{ "email": "inconnu@mail.fr", "password": "azerty" }

HTTP/1.1 404
{ "error": "Aucun compte avec cet e-mail" }

# Journaux du serveur, cette nuit :
# 40 000 appels a /v1/login depuis la meme adresse, entre 2 h et 5 h
```

## Questions
1. Que s'est-il passé cette nuit ? Donnez le nom de l'attaque.
2. Il y a deux problèmes dans cette route. Le second est dans les messages d'erreur : lequel ?
3. Qu'est-ce qu'un attaquant apprend en comparant les deux réponses ?
4. Proposez trois protections, et la réponse HTTP exacte que renvoie la route une fois protégée.

<details><summary>Pistes</summary>

- Au bloc 1, comment s'appelait le fait de limiter le nombre de requêtes ?
- Un bon message d'erreur de connexion ne dit pas ce qui est faux.

</details>

## Réponses
1. Une attaque par force brute : un script a essayé des milliers de mots de passe sur la connexion, sans jamais être bloqué.

2. Les messages (et les codes) sont différents selon que le compte existe ou non.

3. Il sait quels e-mails ont un compte, et peut concentrer ses essais sur ceux-là.

4. Limiter les essais par compte et par adresse IP, ajouter un second facteur, et lever une alerte quand les échecs s'enchaînent.
```http
HTTP/1.1 401 Unauthorized
{ "title": "Identifiants incorrects", "status": 401 }

# après 5 échecs
HTTP/1.1 429 Too Many Requests
Retry-After: 900
{ "title": "Trop de tentatives", "detail": "Compte verrouillé 15 minutes.", "status": 429 }
```

Règle 2 : « On ne laisse jamais essayer à l'infini. »
