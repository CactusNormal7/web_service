# Étape 9 — Aucun secret dans le code

## La recherche dans tout l'historique Git

Image générée à partir de la vraie sortie de `scripts/cherche-secrets.sh`.

![Recherche dans l'historique](historique.png)

## Ce que la recherche ne voit pas

- **Les images** : `preuves/bloc2/case_2/login.png` montre le mot de passe des comptes de démo. Il ne sert qu'à une base locale.
- **Les 4 jetons trouvés** sont ceux des preuves de l'étape 3. Ils étaient valables 15 minutes et sont expirés.
- **`TP/`** contient les faux secrets du cours (cas 8), ce ne sont pas les nôtres.
