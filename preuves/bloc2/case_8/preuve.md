# Étape 8 — Une recherche sans injection

Images générées à partir de vraies requêtes `curl`, sur une copie de la base (port 3977).

## `?q=piz` → les pizzerias

![Recherche piz](recherche_piz.png)

## `?q=' OR '1'='1` → 0 résultat

![Injection : 0 résultat](injection.png)

## La ligne de code qui construit la requête

![Ligne de code](ligne_de_code.png)

Le texte cherché remplace le premier `?` : il est envoyé à part, jamais collé dans le SQL. Un test relit toutes les requêtes du projet (`tests/api.test.mjs`).
