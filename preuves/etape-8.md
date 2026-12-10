# Étape 8 — Le filet de sécurité

12 tests automatisés dans `tests/api.test.mjs`, lancés en une commande : `pnpm test` (build + `node --test`).
Ils couvrent : double paiement, liste plafonnée, profil sans fuite, 404, erreurs 400/422, rate limit, code promo, livreurs.

### Run vert

```console
$ pnpm test
✔ créer une commande renvoie 201 + Location, avec un prix calculé par le serveur (152.950458ms)
✔ payer 3 fois avec la même clé ne crée qu'un seul paiement, et les 3 réponses sont identiques (5.000834ms)
✔ une autre clé crée un nouveau paiement ; une commande déjà payée est refusée (409) (3.205875ms)
✔ un paiement sans Idempotency-Key est refusé avec un message clair (1.385459ms)
✔ la liste est plafonnée : demander 100 000 commandes en renvoie au plus 100 (2.622209ms)
✔ la page suivante continue sans doublon grâce au curseur (0.977583ms)
✔ le profil ne contient ni e-mail, ni téléphone, ni mot de passe (0.487833ms)
✔ une commande inexistante donne un 404 au format Problem Details (1.310416ms)
✔ erreurs : panier vide → 422, JSON illisible → 400, jamais de 500 (1.795459ms)
✔ rate limit : au-delà de la limite → 429 + Retry-After, un autre client n'est pas bloqué (11.592125ms)
✔ code promo : remise appliquée une seule fois ; sans code, rien ne change (1.884958ms)
✔ bonus livreur : 20 positions d'un coup → 429 pour lui seul, les autres livreurs passent (5.626334ms)
ℹ tests 12
ℹ pass 12
ℹ fail 0
```

### Run rouge après sabotage volontaire

Sabotage : dans `server/routes/v1/orders/index.get.ts`, le plafond de la liste passe de 100 à 100 000.

```diff
-const MAX_LIMIT = 100
+const MAX_LIMIT = 100_000 // SABOTAGE volontaire
```

```console
$ pnpm test
✔ créer une commande renvoie 201 + Location, avec un prix calculé par le serveur (153.798084ms)
✔ payer 3 fois avec la même clé ne crée qu'un seul paiement, et les 3 réponses sont identiques (5.202834ms)
✔ une autre clé crée un nouveau paiement ; une commande déjà payée est refusée (409) (3.435708ms)
✔ un paiement sans Idempotency-Key est refusé avec un message clair (1.377916ms)
✖ la liste est plafonnée : demander 100 000 commandes en renvoie au plus 100 (3163.852666ms)
✔ la page suivante continue sans doublon grâce au curseur (1.996208ms)
✔ le profil ne contient ni e-mail, ni téléphone, ni mot de passe (0.55975ms)
✔ une commande inexistante donne un 404 au format Problem Details (2.61475ms)
✔ erreurs : panier vide → 422, JSON illisible → 400, jamais de 500 (1.928ms)
✔ rate limit : au-delà de la limite → 429 + Retry-After, un autre client n'est pas bloqué (11.40225ms)
✔ code promo : remise appliquée une seule fois ; sans code, rien ne change (2.12875ms)
✔ bonus livreur : 20 positions d'un coup → 429 pour lui seul, les autres livreurs passent (5.681209ms)
ℹ tests 12
ℹ pass 11
ℹ fail 1
✖ failing tests:
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  5005 !== 100
```

Le test « la liste est plafonnée » passe au rouge : le sabotage est détecté. Le fichier a ensuite été remis en état (`git checkout`).
