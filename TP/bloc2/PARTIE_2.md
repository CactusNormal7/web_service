# Partie 2 — Sécuriser votre API (~6 h)

Source : `sources/tp.html#partie2` · Résumé du cours : `COURS.md`

On part de **l'API Miamzy du TP 1**, telle qu'elle est. Langage libre. IA autorisée (on décide, elle exécute, `PROMPTS.md` tenu, chaque ligne expliquable). Les résultats du TP 1 doivent toujours passer.

## Sujet : Miamzy ouvre au public
Vrais clients, vrais paiements, et quelqu'un qui va essayer.

| Rôle | Peut |
|---|---|
| Client | commander, payer, voir ses commandes et son profil |
| Livreur | voir les commandes qu'il livre, les marquer livrées |
| Admin | tout voir |
| Partenaire (étape 10) | lire les commandes d'un restaurant, rien modifier |

Chaque étape : questions à trancher (→ `DECISIONS.md`) → résultat attendu (vérifié) → preuve dans `preuves/bloc2/case_N/` (N = numéro de l'étape).

---

## Étape 1 — Des comptes et des rôles (45 min) · Règle 2
**À décider** : tableau rôles / droits ; fonction de hachage (et pourquoi pas SHA-256) ; qui peut créer un admin.
- [ ] Route d'inscription → rôle `client`, quoi qu'on envoie
- [ ] Aucun mot de passe lisible en base (bcrypt ou Argon2)
- [ ] Le mot de passe n'apparaît dans aucune réponse
- [ ] Seed : au moins 2 clients, 1 livreur, 1 admin
- **Preuve** : capture de la table users + tableau rôles/droits dans `DECISIONS.md`

## Étape 2 — Une connexion qui rend un jeton (1 h) · Règle 3
**À décider** : contenu du jeton (et ce qu'on n'y met pas) ; algorithme ; durée de vie et expiration.
- [ ] Bons identifiants → 200 + jeton signé, valable ≤ 15 min
- [ ] Mauvais identifiants → 401, même message que le compte existe ou non
- [ ] Toutes les routes du TP 1 → 401 sans jeton
- [ ] Jeton expiré → 401
- **Preuve** : captures connexion / appel sans jeton / jeton expiré
- Astuce : durée configurable pour tester l'expiration.

## Étape 3 — Un jeton qu'on ne peut pas modifier (20 min) · Règle 3
**À décider** : on lit ou on vérifie le jeton (trouver la ligne) ; que fait l'API d'un jeton sans signature.
- [ ] Rôle modifié à la main → 401
- [ ] Jeton sans signature (`alg: none`) → 401
- [ ] Jeton signé avec une autre clé → 401
- **Preuve** : les 3 requêtes + réponses (jwt.io pour forger)

## Étape 4 — Chacun ses commandes (40 min) · Règle 1
**À décider** : d'où vient l'identité dans les requêtes BDD ; ce que voit un livreur / un admin ; 404 ou 403.
- [ ] La liste ne contient que les commandes du client connecté
- [ ] Commande d'un autre → 404 (ou 403 justifié)
- [ ] Profil d'un autre → même réponse
- [ ] Payer la commande d'un autre → refusé
- **Preuve** : 2 comptes clients, mêmes requêtes côte à côte

## Étape 5 — Des routes réservées (30 min) · Règle 5
**À décider** : quelles routes pour quel rôle ; où placer le contrôle pour ne jamais l'oublier.
- [ ] Route admin : toutes les commandes de tous les clients
- [ ] Appelée par un client → 403
- [ ] Appelée sans jeton → 401
- [ ] Un livreur peut passer une commande à « livrée », un client non
- **Preuve** : les 3 appels à la route admin (admin, client, sans jeton)
- Astuce : refus par défaut, une route sans règle est fermée.

## Étape 6 — Une connexion qu'on ne peut pas forcer (30 min) · Règle 2
**À décider** : compter par compte, par IP, ou les deux ; nombre d'essais et durée du blocage ; la limite du TP 1 suffit-elle ?
- [ ] Après 5 échecs sur le même compte → 429 + `Retry-After`
- [ ] Pendant le blocage, même le bon mot de passe est refusé
- [ ] Échecs journalisés, sans le mot de passe tenté
- **Preuve** : la série de 6 appels avec les réponses

## Étape 7 — Des champs et des valeurs vérifiés (40 min) · Règle 6
**À décider** : champs autorisés par route d'écriture ; valeurs permises par champ ; ce que calcule le serveur.
- [ ] Modifier son profil avec `"role": "admin"` → le rôle ne change pas
- [ ] Commande avec quantité négative → 422
- [ ] Commande avec son propre prix → prix ignoré
- [ ] Statut de commande inexistant → 422
- **Preuve** : les 4 requêtes + réponses
- Astuce : réutiliser le contrat OpenAPI du TP 1.

## Étape 8 — Une recherche sans injection (40 min) · Règle 7
**À décider** : comment le code construit la requête ; y a-t-il du SQL brut dans le projet ?
- [ ] Recherche de restaurants par nom : `?q=piz` → les pizzerias
- [ ] `?q=' OR '1'='1` → 0 résultat
- [ ] Aucune requête du projet construite en collant du texte reçu
- **Preuve** : les 2 recherches + la ligne qui construit la requête

## Étape 9 — Aucun secret dans le code (20 min) · Règle 8
**À décider** : la liste de tous les secrets ; où ils vivent, comment un nouveau membre les récupère.
- [ ] Clé de signature et mdp BDD nulle part dans le code
- [ ] Fichier de secrets ignoré par Git + fichier d'exemple sans valeurs
- [ ] Historique Git sans aucun secret
- [ ] Clé de signature ≥ 32 caractères aléatoires
- **Preuve** : recherche des secrets dans tout l'historique Git (`git log -p -S ...` / gitleaks)
- Astuce : un secret déjà dans l'historique se **change**.

## Étape 10 — Un jeton partenaire en lecture seule (40 min) · Règle 4
**À décider** : comment le jeton dit ce qu'il autorise (scope) ; où on vérifie ; comment révoquer ce partenaire seul.
- [ ] On peut émettre un jeton limité à la lecture des commandes d'un restaurant
- [ ] Lire les commandes de ce restaurant → 200
- [ ] Créer ou payer une commande → 403
- [ ] Lire les commandes d'un autre restaurant → 403 ou 404
- **Preuve** : les 3 appels avec le jeton partenaire

## Étape 11 — Les tests de sécurité (45 min) · toutes les règles
**À décider** : quelles attaques (au moins une par règle) ; comment créer comptes et jetons de test.
- [ ] Au moins 6 tests automatisés, chacun rejoue une attaque et vérifie le refus (bon code + rien modifié en base)
- [ ] Une seule commande lance tous les tests, TP 1 compris (`pnpm test`)
- [ ] README : lancer l'API, les tests, créer les comptes de démo
- **Preuve** : sortie de la commande de test

## Étape 12 — Bonus : l'écran d'autorisation (1 h) · Règle 4
- [ ] Page « Cette application souhaite lire vos commandes : Refuser / Autoriser »
- [ ] Autoriser → jeton limité pour ce client
- [ ] Route de révocation → le jeton est ensuite refusé
- **Preuve** : courte vidéo ou 3 captures

---

## Rendu (même dépôt que le TP 1)
- `REPONSES-BLOC2.md` (partie 1)
- la suite de `DECISIONS.md`
- `preuves/bloc2/`
- `PROMPTS.md` si IA utilisée

## Barème (/20)
| Partie | Livrable | Points |
|---|---|---|
| 1 | `REPONSES-BLOC2.md` : bonne faille, ce que fait l'attaquant, correction | 7 |
| 2 | API + `preuves/bloc2/` : étapes 1 à 10, 1 pt chacune | 10 |
| 2 | Tests + README : étape 11 | 3 |
