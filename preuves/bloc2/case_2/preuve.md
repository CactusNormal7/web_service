# Étape 2 — Une connexion qui rend un jeton

Le contenu du jeton, l'algorithme et la durée de vie sont expliqués dans `DECISIONS.md` (bloc 2, étape 2).

## Connexion → 200 et un jeton valable 15 minutes (`expiresIn: 900`)

![Connexion : 200](login.png)

## Appel sans jeton → 401

![Sans jeton : 401](no_token.png)

## Appel avec un jeton expiré → 401

![Jeton expiré : 401](expired.png)
