# CAS 8 — « C'est bon, je l'ai retirée »

> Dépôt Git public d'une startup (12 min). Un développeur a poussé une clé par erreur, s'en est rendu compte, et l'a retirée dans le commit suivant. Le dépôt est public.

```bash
$ git log --oneline
a41c9e2 retire la cle du fichier de config
7be0d13 ajoute l'envoi d'e-mails
3c2f001 premier commit

$ git show 7be0d13:config.js
module.exports = {
  MAIL_API_KEY: "SG.x8Kq2vLm...",
  DB_PASSWORD: "admin123"
};
```

## Questions
1. La clé est-elle encore accessible ? Comment ?
2. Il y a un second problème dans ce fichier, indépendant de Git. Lequel ?
3. Quelle est la première chose à faire, avant même de toucher au dépôt ?
4. Comment l'équipe aurait-elle dû ranger ces deux valeurs ?

<details><summary>Pistes</summary>

- Git n'oublie rien.
- Un secret qui a fuité ne se cache pas : il se remplace.

</details>

## Réponses
1. Oui : le commit `7be0d13` est toujours dans l'historique, `git show` l'affiche à n'importe qui.

2. Le mot de passe de la base est très faible (`admin123`), et lui aussi est écrit dans le code.

3. Changer la clé (et le mot de passe de la base) tout de suite.

4. Dans des variables d'environnement : `process.env.MAIL_API_KEY`, un `.env` ignoré par Git et un `.env.example` sans valeurs.

Règle 8 : « Un secret dans le code n'en est plus un. »
