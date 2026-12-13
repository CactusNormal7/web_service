# Journal de prompts

Prompts envoyés à l'IA (Claude Code), recopiés tels quels, avec le récapitulatif de ce qui a été changé dans le dépôt.

---

# Bloc 2 — Attaquer, puis sécuriser

## Prompt 1 — 11/12/2026
> @tp.html et @coursChap2.html
>
> range les, résume les, fait des étapes etc

**Changements effectués**
- Création du dossier `TP/bloc2/` (structure calquée sur le TP 1).
- `COURS.md` : résumé du chapitre 2 (vocabulaire, les 8 notions, les 8 règles, codes de refus, checklist avant mise en ligne).
- `PARTIE_1.md` : consignes des études de cas + checklist des 9 cas + format de `REPONSES-BLOC2.md`.
- `PARTIE_2.md` : étapes 1 à 12 en checklist (questions à trancher, résultats attendus, preuve, règle concernée) + rendu + barème.
- `CASE_1.md` à `CASE_9.md` : un fichier par cas (énoncé, code, questions, pistes repliées, section Réponses vide). Aucune réponse générée : l'IA est interdite en partie 1.
- Déplacement des sources : `tp.html` → `TP/bloc2/sources/tp.html`, `coursChap2.html` → `TP/bloc2/sources/cours.html`.

**Commit**
```
feat(tp2): ajoute le cours, les consignes et les études de cas du bloc 2
```

## Prompt 2 — 11/12/2026
> organise mieux vis a vis des differents tp
>
> que ça suite une strucutre plus claire

**Changements effectués**
- Même structure pour les deux TP : `TP/bloc1/` et `TP/bloc2/`, chacun avec `COURS.md`, `PARTIE_1.md`, `PARTIE_2.md` et `cas/CASE_N.md`.
- TP 1 déplacé avec `git mv` (historique conservé) : `TP/CASE_*.md` → `TP/bloc1/cas/`, `TP/PARTIE_*.md` → `TP/bloc1/`.
- Cas du TP 2 déplacés dans `TP/bloc2/cas/`.
- Nouveau `TP/bloc1/COURS.md` : lien du cours + les 9 règles du bloc 1.
- Nouveau `TP/README.md` : sommaire des deux blocs.
- Preuves séparées par bloc : `preuves/etape-*.md` → `preuves/bloc1/`, création de `preuves/bloc2/`.
- `scripts/preuves.sh` écrit maintenant dans `preuves/bloc1/`.
- `README.md` : tableau des fichiers mis à jour avec les nouveaux chemins.

**Commit**
```
refactor(tp): range les TP par bloc et sépare les preuves

- TP 1 déplacé dans TP/bloc1/ (cas dans cas/), TP 2 dans TP/bloc2/
- ajoute TP/README.md (sommaire) et TP/bloc1/COURS.md
- preuves du TP 1 dans preuves/bloc1/, crée preuves/bloc2/
- scripts/preuves.sh et README.md suivent les nouveaux chemins
- ajoute PROMPTS.md (journal des prompts)
```

## Prompt 3 — 11/12/2026
> creait le fichier prompt.md
>
> tu tiendras compte de tt les prompts que je fais depuis l'ajout du tp2, donc les quelques derniers inclues
>
> et tu ajouterais un récapitulatif des changements effectués a chaque fois

**Changements effectués**
- Création de `PROMPTS.md` à la racine (nom demandé par le rendu du TP), avec les prompts du bloc 2 et le récapitulatif des changements de chacun.
- `README.md` : ajout de `PROMPTS.md` dans le tableau des fichiers.

**Commit** : inclus dans le commit du prompt 2 (`refactor(tp): …`).

## Prompt 4 — 11/12/2026
> fait moi les 2 différents commits, dans le cas des commits tu inscris aussi les msg de commit dans le journal de prompt
>
> toujours conventional commit

**Changements effectués**
- Deux commits au format Conventional Commits : un pour le contenu du bloc 2 (prompt 1), un pour la réorganisation (prompts 2 et 3).
- Les messages de commit sont recopiés sous chaque prompt dans ce journal.

**Commit** : ce journal est inclus dans le commit `refactor(tp): …`.

## Prompt 5 — 11/12/2026
> j'ai rempli les réponses des 9 cas, review les avant que je commit stp
>
> vérifie que ça répond bien aux questions et que je cite la bonne règle, et reformule si c'est pas clair

**Changements effectués**
- Relecture des réponses de `TP/bloc2/cas/CASE_1.md` à `CASE_9.md` : réponses aux 4 questions, code corrigé, règle du bloc 2 citée.
- Reformulation des réponses pas assez claires, sans changer le fond.

**Commit** : aucun, fait au prompt suivant.

## Prompt 6 — 11/12/2026
> fait les commits mais sépare les différents fichiers, un commit par cas

**Changements effectués**
- 9 commits, un par fichier `TP/bloc2/cas/CASE_N.md`, avec le titre du cas comme message (Conventional Commits).

**Commits**
```
docs(tp2): Le bulletin de Léa
docs(tp2): Deux réponses, une nuit agitée
docs(tp2): Qui es-tu ? Je te crois sur parole
docs(tp2): Le partenaire nutrition
docs(tp2): Le bouton invisible
docs(tp2): Le tarif qui n'existe pas
docs(tp2): La recherche
docs(tp2): « C'est bon, je l'ai retirée »
docs(tp2): Neuf lignes, combien de failles ?
```

## Prompt 7 — 13/12/2026
> ok, cest quoi la suite du tp ?

**Changements effectués** : aucun, rappel des étapes restantes du bloc 2.

## Prompt 8 — 13/12/2026
> fait le fichier reponse-bloc2.md alors, et reporte y les différents cas

**Changements effectués**
- Création de `REPONSES-BLOC2.md` à la racine : réponses des 9 cas reportées depuis `TP/bloc2/cas/`, rangées au format demandé (problème, ce que l'attaquant peut faire, règle, correction).
- Quelques phrases ajoutées par l'IA pour compléter le format : cas 2 (essais jamais bloqués), cas 4 (lecture des données si la clé fuit), cas 5 (export des clients), cas 6 (API qui enregistre tout, billet à 0 €), cas 7 (texte collé dans le SQL), cas 8 (e-mails et accès à la base).
- `README.md` : ajout de `REPONSES-BLOC2.md` dans le tableau des fichiers.

**Commit**
```
docs(tp2): ajoute les réponses aux études de cas du bloc 2
```

## Prompt 9 — 13/12/2026
> Cest ok, tu peux commit

**Changements effectués** : commit de `REPONSES-BLOC2.md`, `README.md` et `PROMPTS.md`.

**Commit** : celui du prompt 8.
