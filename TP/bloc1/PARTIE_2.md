# Partie 2 — Développer votre API (~8 h sur 2 séances)

Source : https://ic-etagsolutions.com/cours/web-services/chapitre-1/tp.html

Langage libre. IA autorisée sous conditions (voir `PROMPTS.md`).

## Sujet : Miamzy
Startup de livraison de repas. 5 besoins :
1. lister les commandes ;
2. voir une commande ;
3. créer une commande dans un restaurant ;
4. payer une commande ;
5. voir un profil utilisateur.

Pas d'authentification pour l'instant (Bloc 2).

- **Libre** : langage, framework, base de données, noms des routes, forme des réponses.
- **Imposé** : le résultat attendu de chaque étape, et sa preuve.

Chaque étape : questions à trancher avant de coder → résultat attendu (vérifié à la démo) → preuve (capture ou test dans `preuves/`).

## Étape 0 — Choisir et décrire (40 min)
- Choisir la stack et la BDD.
- Écrire un contrat (OpenAPI conseillé, tableau Markdown accepté) : chaque route, entrées, sorties, erreurs.
- Les prix ont une unité indiquée, les dates un format indiqué.
- Contrat commité avant tout code.
- **Preuve** : fichier du contrat + première ligne de `DECISIONS.md`.

## Étape 1 — Les cinq routes qui marchent (1 h 15)
- Les 5 routes selon le contrat.
- Pas de verbe dans les URLs, tout sous une version.
- Au moins 20 restaurants et 5 000 commandes en base.
- Créer une commande renvoie un code de création (pas un simple 200).
- **Preuve** : captures Bruno / Postman / curl.

## Étape 2 — Des erreurs qui disent la vérité (45 min)
- 404 pour une commande inexistante.
- 400 ou 422 avec un message utile pour un panier vide.
- 4xx (jamais 500) pour un JSON illisible.
- Une seule forme d'erreur partout.
- **Preuve** : 3 captures d'erreurs différentes avec la même forme.

## Étape 3 — Une liste qui ne déborde jamais (45 min)
- Pagination : taille par défaut + maximum, numéro de page ou curseur.
- Une demande de 100 000 éléments ne renvoie pas plus que le maximum.
- La requête ne lit que la page demandée.
- **Preuve** : capture de la requête à 100 000 + requête SQL dans `DECISIONS.md`.

## Étape 4 — Un paiement qu'on peut rejouer (1 h)
Clés d'idempotence (slides 23-24 : la partie la plus importante du TP).
- Même paiement 3 fois avec la même clé → 1 seul paiement.
- Les 3 réponses sont identiques.
- Une autre clé → un nouveau paiement.
- Paiement sans clé → refusé avec un message clair.
- **Preuve** : les 3 réponses côte à côte + la table des paiements.

## Étape 5 — Un profil sans fuite (30 min)
- La route profil ne renvoie jamais email, téléphone, hash du mot de passe.
- Aucune autre route ne renvoie un user complet.
- **Preuve** : capture de la réponse + liste des champs en BDD.

## Étape 6 — Un compteur à l'entrée (1 h)
Rate limiting. À décider : ce qu'on compte (IP, user, clé API), la limite, check avant ou après la BDD, comment le compteur marche avec 3 serveurs.
- Au-delà de la limite → 429.
- La réponse dit quand réessayer.
- Un 2ᵉ client n'est pas bloqué.
- Une requête refusée ne touche pas la BDD.
- **Preuve** : une boucle de 200 requêtes écrite soi-même, avec le compte de 200 et de 429 + la réponse « 3 serveurs » dans `DECISIONS.md`.

## Étape 7 — Une évolution sans casse (45 min)
Ajouter des codes promo sans casser les 40 000 apps installées.
- Commande avec code → prix réduit.
- Commande sans code → comme avant.
- Aucun champ existant renommé ou supprimé.
- Contrat mis à jour.
- **Preuve** : 2 captures (avec / sans code) + ligne dans `DECISIONS.md`.

## Étape 8 — Le filet de sécurité (1 h)
- Au moins 6 tests automatisés, lancés en une commande.
- Couvrent au minimum : double paiement, liste plafonnée, profil sans fuite, un 404.
- Un README explique comment lancer l'API et les tests.
- **Preuve** : run vert + run rouge après un sabotage volontaire.

## Bonus — Étape 9 — Le téléphone du livreur (1 h)
- Les livreurs envoient leur position toutes les 5 s, les clients peuvent la lire.
- Un livreur qui envoie 50 positions/s reçoit des 429 sans ralentir les autres.
- **Preuve** : démo avec 2 livreurs simulés.

## Livrables et notation (sur 20)
| Élément | Points |
|---|---|
| Partie 1 — `REPONSES.md` | 7 |
| Partie 2 — API + `preuves/` (étapes 1 à 8, 1 pt chacune) | 8 |
| Partie 2 — contrat + `DECISIONS.md` (justifié, cohérent avec le code) | 3 |
| Partie 2 — démo du 10 décembre (3 résultats tirés au sort, montrés et expliqués) | 2 |

À rendre pour le 10 décembre : lien du repo Git. À la racine : `REPONSES.md`, `DECISIONS.md`, le contrat, `preuves/`, un README, et `PROMPTS.md` si IA utilisée.
