# Étape 6 — Une connexion qu'on ne peut pas forcer

Images générées à partir de vraies requêtes `curl`, sur une copie de la base (port 3977).

Le compteur est dans `server/utils/loginGuard.ts`, utilisé par `server/routes/v1/login.post.ts`. Les tests automatiques sont dans `tests/api.test.mjs`.

## La série d'appels : 5 échecs (401), puis blocage (429)

Le 7e appel utilise le bon mot de passe : il est refusé aussi.

![Série de 7 appels](serie_appels.png)

## Les journaux du serveur, sans le mot de passe essayé

![Journaux](journaux.png)
