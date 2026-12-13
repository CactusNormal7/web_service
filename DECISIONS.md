# Journal des décisions

Une ligne = une décision + son « parce que ».

## Étape 0 — Choisir et décrire
- **Stack : Nuxt 4 (serveur Nitro / h3) + TypeScript**, parce que le projet était déjà initialisé avec et que Nitro gère routes par fichier, middlewares et build de prod sans dépendance en plus.
- **Base : SQLite via `node:sqlite`** (natif dans Node), parce qu'il n'y a rien à installer pour la démo, que les requêtes sont en SQL classique (`LIMIT`, index, contrainte `UNIQUE`) et qu'on passerait à PostgreSQL sans changer la logique.
- **Contrat : `openapi.yaml` (OpenAPI 3.1) écrit et commité avant le code**, parce que front et back doivent se mettre d'accord sur les formats avant de coder (cas 8).
- **Prix en centimes entiers (`…Cents`) + `currency: "EUR"`**, parce qu'un flottant arrondit mal l'argent et que l'unité est écrite dans le nom du champ.
- **Dates en ISO 8601 UTC**, parce que c'est lisible, triable et compris par `new Date()` partout (pas de timestamp Unix ambigu, cas 8).
- **Erreurs en Problem Details (RFC 9457)**, parce que c'est un standard : une seule forme d'erreur, lisible par n'importe quel client.
- **Routes** : `GET /v1/orders`, `GET /v1/orders/{id}`, `POST /v1/restaurants/{id}/orders`, `POST /v1/orders/{id}/payments`, `GET /v1/users/{id}`, parce que ce sont des noms au pluriel avec l'action dans le verbe, et qu'une commande appartient à un restaurant.
- **Le paiement est une ressource (`/payments`) créée en POST**, parce que payer crée quelque chose (un débit), ce n'est pas une modification de la commande.

## Étape 1 — Les cinq routes
- **Création d'une commande → `201 Created` + en-tête `Location`**, parce que le client sait qu'une ressource a été créée et où la relire.
- **Le prix est recalculé depuis la table `dishes`**, parce qu'un prix envoyé par le client peut être modifié.
- **Données de démo générées au démarrage (25 restaurants, 200 utilisateurs, 5 000 commandes) avec un générateur déterministe**, parce que tout le monde obtient la même base, et donc les mêmes captures.

## Étape 2 — Des erreurs qui disent la vérité
- **Un seul point de sortie des erreurs (`server/error.ts`)**, parce qu'une erreur prévue (404, 422…) ou imprévue (500) sort alors toujours avec la même forme.
- **JSON illisible → 400, JSON lisible mais métier refusé (panier vide, plat d'un autre restaurant) → 422**, parce que le 400 veut dire « je n'ai pas compris » et le 422 « j'ai compris mais je refuse ».
- **Le corps est lu en texte puis parsé dans un `try`**, parce qu'un `JSON.parse` qui plante ne doit jamais donner un 500.
- **Un 500 ne renvoie qu'un message générique**, parce qu'une stack trace donne des infos à un attaquant.

## Étape 3 — Une liste qui ne déborde jamais
- **Pagination par curseur, 20 par défaut, 100 maximum ; une demande plus grande est ramenée à 100 (pas d'erreur)**, parce que le client reçoit quand même une réponse utile et que `page.limit` lui dit ce qui a été appliqué.
- **Curseur plutôt que numéro de page**, parce que `OFFSET 4900` fait lire 4 900 lignes pour rien, et que les pages ne se décalent pas quand une commande arrive.
- **Requête SQL réellement exécutée** (on lit `limit + 1` lignes pour savoir s'il y a une page suivante) :
  ```sql
  SELECT id, user_id, restaurant_id, status, total_cents, created_at
  FROM orders WHERE id < :cursor ORDER BY id DESC LIMIT :limit + 1;
  SELECT ... FROM order_items WHERE order_id IN (...ids de la page);
  ```
  Les lignes de commande sont chargées en une seule requête pour la page, pas une par commande (pas de N+1).

## Étape 4 — Un paiement qu'on peut rejouer
- **`Idempotency-Key` obligatoire, sinon 400**, parce que sans clé le serveur ne peut pas reconnaître un nouvel essai, et le cas 4 (trois dons) recommence.
- **Clé stockée en `UNIQUE` dans `payments` avec le code et le corps de la réponse**, parce que le rejeu renvoie exactement la même réponse sans refaire le débit, et que la base refuse un doublon même en cas de bug.
- **Paiement, mise à jour de la commande et réponse enregistrés dans la même transaction**, parce qu'on n'a jamais un débit sans clé enregistrée (ou l'inverse).
- **Nouvelle clé sur une commande non payée → nouveau paiement ; nouvelle clé sur une commande déjà payée → 409**, parce qu'une nouvelle clé veut dire une nouvelle demande, mais qu'une commande ne se paie qu'une fois.
- **Même clé pour une autre commande → 422**, parce qu'une clé ne doit désigner qu'une seule demande.
- **Le montant est calculé par le serveur**, parce que le client ne doit pas choisir combien il paie.

## Étape 5 — Un profil sans fuite
- **Le `SELECT` ne lit que `id, display_name, created_at`**, parce qu'un champ qu'on ne lit pas ne peut pas fuiter, même si quelqu'un fait un `return user` par erreur plus tard.
- **Les commandes renvoient `userId`, jamais l'objet utilisateur**, parce qu'aucune autre route ne doit renvoyer un utilisateur complet.

## Étape 6 — Un compteur à l'entrée
- **On compte par `X-Api-Key` si elle est envoyée, sinon par IP**, parce qu'une école entière derrière une seule IP ne doit pas être bloquée à cause d'un seul client.
- **100 requêtes / 60 s par client**, parce qu'un humain ne fait pas plus d'une requête par seconde en moyenne, et qu'un script qui boucle est arrêté vite.
- **Le contrôle est fait dans un middleware, avant les routes**, parce qu'une requête refusée ne doit pas coûter de requête SQL.
- **Au-delà : 429 + `Retry-After`** (et `RateLimit-Limit` / `RateLimit-Remaining` sur chaque réponse), parce que le client sait quand réessayer au lieu de boucler.
- **Avec 3 serveurs** : le compteur en mémoire ne marche plus (chaque serveur aurait sa propre limite, donc 300 au lieu de 100). Il faut un compteur partagé dans **Redis** (`INCR` + `EXPIRE` sur la clé `client:fenêtre`), atomique et très rapide, consulté par les 3 serveurs avant la base. Ici, un seul serveur, donc compteur en mémoire.

## Étape 7 — Une évolution sans casse
- **Codes promo ajoutés dans `/v1`, sans `/v2`**, parce que le changement est seulement additif : un champ facultatif en entrée et trois nouveaux champs en sortie, donc les 40 000 applis installées continuent de marcher sans mise à jour.
- **`totalCents` garde son sens « montant à payer » ; la remise va dans les nouveaux champs `subtotalCents` / `discountCents` / `promoCode`**, parce que les anciennes applis affichent et paient `totalCents` : elles affichent le bon prix sans rien connaître des promos.
- **Pas de nouveau champ obligatoire**, parce qu'un paramètre obligatoire ajouté casse tous les anciens clients (cas 7).
- **Colonnes ajoutées en base avec `ALTER TABLE ADD COLUMN`, jamais renommées**, parce que l'ancienne base se met à jour sans perte.
- **Code inconnu ou expiré → 422** (pas de commande créée au plein tarif en silence), parce que le client croit avoir une remise.
- **Remise appliquée une seule fois sur le sous-total, arrondie au centime**, parce que c'est exactement le bug du cas 9.
- **Contrat passé en 1.1.0** avec un historique, parce que le contrat doit suivre le code.

## Étape 8 — Le filet de sécurité
- **Tests avec `node:test` (intégré à Node), lancés par `pnpm test`**, parce qu'il n'y a aucune dépendance à installer et qu'une seule commande build puis teste.
- **Les tests démarrent le vrai serveur de prod sur une base neuve dans un dossier temporaire**, parce qu'on teste ce qui tourne vraiment (middleware, gestion d'erreurs, SQL) et que chaque run part du même état.
- **Chaque test vérifie le résultat métier, pas seulement le code HTTP** (nombre de paiements en base, champs du profil, montant après remise), parce qu'un test qui ne regarde que le 200 dit toujours oui (cas 9).
- **Chaque test a sa propre `X-Api-Key`**, parce que sinon le test du rate limit bloquerait les autres.

## Bonus étape 9 — Le téléphone du livreur
- **`PUT /v1/drivers/{id}/position`**, parce qu'on remplace la position courante : renvoyer deux fois la même position ne change rien (idempotent).
- **Limite propre à chaque livreur : 3 positions / 5 s, vérifiée avant de lire le corps**, parce qu'un livreur normal en envoie une toutes les 5 s (+ marge réseau) et qu'un livreur bugué ne doit bloquer que lui.
- **Positions gardées en mémoire, pas en base**, parce qu'on n'a besoin que de la dernière, qu'elle est périmée en quelques secondes, et que des milliers d'écritures par minute ne doivent pas ralentir les commandes. Avec plusieurs serveurs : Redis avec une expiration de 30 s.

---

# Bloc 2 — Sécuriser l'API — Groupe : Jules BESSON

## Étape 1 — Des comptes et des rôles
- **Trois rôles : `client`, `livreur` et `admin`**, parce que ce sont ceux du sujet et que chacun a des droits différents. Le partenaire (étape 10) aura un jeton limité, pas un rôle.
- **Seul un admin peut créer un compte admin ou promouvoir un compte en admin**, parce que sinon n'importe qui se donne tous les droits.
- **L'inscription publique crée toujours un `client`, quoi qu'on envoie**, parce que le rôle ne vient jamais du client (règle 6).
- **Le premier admin est créé par le seed**, parce qu'il faut déjà un admin pour en créer un autre.
- **Les routes réservées à l'admin arrivent avec les jetons (étapes 2 et 5)**, parce que sans connexion, tout le monde pourrait les appeler.
- **Mots de passe hachés avec Argon2id (natif dans Node ≥ 24.7, 19 Mio, 2 passes)**, parce qu'il est lent et gourmand en mémoire exprès, avec un sel par mot de passe. SHA-256 est fait pour être rapide : un attaquant qui vole la base teste des milliards de mots de passe par seconde.
- **Mot de passe des comptes de démo dans `DEMO_PASSWORD`, sinon ils ne sont pas créés**, parce qu'un mot de passe admin écrit dans le code serait public (règle 8).
- **E-mail déjà pris → 409**, parce que l'utilisateur doit comprendre pourquoi son inscription échoue. Limite connue : cela révèle qu'un compte existe.

| Action | Sans compte | `client` | `livreur` | `admin` |
|---|---|---|---|---|
| S'inscrire, se connecter | oui | oui | oui | oui |
| Passer une commande, la payer | non | oui, les siennes | non | non |
| Voir une commande | non | les siennes | celles qu'il livre | toutes |
| Marquer une commande livrée | non | non | celles qu'il livre | non |
| Envoyer sa position | non | non | la sienne | non |
| Voir un profil | non | le sien | le sien | tous |
| Créer un admin, promouvoir un compte | non | non | non | oui |

- **Écarté** : SHA-256 pour les mots de passe, parce qu'il est trop rapide. Un rôle « partenaire », parce qu'un jeton limité suffit.

## Étape 2 — Une connexion qui rend un jeton
- **Le jeton contient l'identifiant (`sub`), le rôle et les dates (`iat`, `exp`), rien d'autre**, parce que n'importe qui peut lire un JWT : pas d'e-mail, pas de téléphone, et surtout pas de mot de passe.
- **Signature HS256**, parce que la même API signe et vérifie : une seule clé secrète suffit. RS256 servirait si d'autres services devaient vérifier nos jetons.
- **Bibliothèque `jose` plutôt qu'une vérification écrite à la main**, parce qu'une petite erreur dans ce code ouvre toute l'API.
- **Durée de vie de 15 minutes, jamais plus, réglable avec `JWT_TTL_S`**, parce qu'un jeton volé ne sert pas longtemps, et qu'on peut tester l'expiration sans attendre.
- **Jeton expiré → 401, l'utilisateur se reconnecte**, parce que c'est le plus simple. On a écarté le jeton de renouvellement (refresh token), pas demandé ici.
- **Même message 401 que le compte existe ou non, avec un hachage calculé dans les deux cas**, parce que sinon le message ou le temps de réponse dirait quels e-mails ont un compte.
- **Contrôle dans un middleware, avec une liste courte de routes publiques (connexion et inscription)**, parce qu'une route ajoutée plus tard est fermée par défaut.
- **Sans `JWT_SECRET` d'au moins 32 caractères, l'API refuse de démarrer**, parce qu'une clé par défaut serait connue de tous.
- **Limite connue : le rôle est figé dans le jeton**, donc un changement de rôle prend effet au plus 15 minutes plus tard.
- **Écarté** : RS256, parce qu'un seul service signe et vérifie. Le jeton de renouvellement, parce qu'il n'est pas demandé et qu'il faudrait le stocker et le révoquer.

## Étape 3 — Un jeton qu'on ne peut pas modifier
- **Le jeton est vérifié, pas seulement lu**, avec `jwtVerify` dans `server/utils/jwt.ts`, parce que le rôle n'est utilisé qu'une fois la signature et l'expiration contrôlées.
- **Seul l'algorithme HS256 est accepté**, parce que c'est le serveur qui choisit l'algorithme, pas le jeton : un jeton sans signature (`alg: none`) est refusé.
- **Même message 401 pour un jeton falsifié ou expiré**, parce qu'un attaquant n'a pas à savoir quelle vérification l'a bloqué.
- **Écarté** : lire le jeton avec un simple décodage, parce que n'importe qui pourrait y écrire `admin`. Laisser le jeton choisir son algorithme, parce que `none` passerait.

## Étape 4 — Chacun ses commandes
- **L'identité vient toujours du jeton vérifié**, jamais de l'URL ni du corps, parce que le client peut écrire ce qu'il veut dedans. Le `userId` envoyé à la création d'une commande est ignoré (et non refusé), pour ne pas casser les anciennes applis.
- **Le propriétaire est dans la requête SQL** (`WHERE id = ? AND user_id = ?`), parce qu'une commande qu'on ne lit pas ne peut pas fuiter.
- **Une seule fonction décide des commandes visibles (`server/utils/access.ts`)**, parce qu'une règle recopiée dans chaque route finit par être oubliée. Client : les siennes. Livreur : celles qu'il livre. Admin : toutes. Rôle inconnu : aucune.
- **404 pour la commande ou le profil d'un autre, avec le même message que s'ils n'existaient pas**, parce qu'un 403 confirmerait que l'objet existe.
- **Payer : seulement sa propre commande.** Un autre client reçoit 404. L'admin reçoit 403, parce qu'il voit déjà la commande : il n'y a rien à cacher.
- **Le propriétaire est vérifié avant l'`Idempotency-Key`**, parce que sinon rejouer la clé d'un autre renverrait son paiement.
- **Colonne `driver_id` ajoutée aux commandes**, parce qu'il faut savoir qui livre quoi. Pour l'instant, c'est le seed qui attribue 10 commandes au livreur de démo.
- **Écarté** : répondre 403 pour la commande d'un autre, parce que cela confirme qu'elle existe. Refuser un `userId` envoyé en trop, parce que cela casserait les anciennes applis.

## Étape 5 — Des routes réservées
- **Un seul tableau « route → rôles autorisés » (`server/utils/routeRules.ts`), lu avant chaque requête**, parce qu'un contrôle écrit dans chaque route finit par être oublié.
- **Une route absente du tableau répond 404, même si son fichier existe**, parce qu'un oubli doit fermer la route, pas l'ouvrir. Un test compare le tableau aux fichiers de routes.
- **401 sans jeton valable, 403 si le rôle n'a pas le droit**, parce que ce sont deux problèmes différents : « qui êtes-vous ? » et « vous n'avez pas le droit ».
- **`/v1/admin/…` réservé à l'admin** : voir toutes les commandes, créer un compte admin ou livreur, promouvoir un compte en admin.
- **Commander et payer : clients seulement. Marquer livrée : seulement le livreur chargé de la commande**, parce que chaque rôle ne fait que son travail.
- **Seule une commande payée peut être livrée (409 sinon)**, parce qu'on ne livre pas ce qui n'est pas payé.
- **Date de livraison dans une colonne à part (`delivered_at`)**, parce que SQLite ne sait pas modifier la contrainte sur `status` sans recréer la table. L'API renvoie `status: delivered`.
- **L'identifiant d'un livreur est maintenant celui de son compte** (avant : 20 livreurs simulés), parce qu'il faut savoir que c'est bien lui qui envoie sa position. Un client ne suit que le livreur de sa commande en cours.
- **Limites connues** : un changement de rôle attend le prochain jeton (15 minutes au plus), et aucune route ne permet encore d'attribuer une livraison ni de retirer le rôle admin.
- **Écarté** : un contrôle du rôle écrit dans chaque route, parce qu'on finit par en oublier un. Recréer la table des commandes pour ajouter le statut « livrée », parce qu'une colonne suffit.

## Étape 6 — Une connexion qu'on ne peut pas forcer
- **Les échecs sont comptés par compte et par adresse IP**, parce que les deux attaques existent : beaucoup de mots de passe sur un compte, ou un mot de passe sur beaucoup de comptes.
- **5 échecs par compte, 20 par IP, puis 15 minutes de blocage (429 + `Retry-After`)**, parce qu'un humain se trompe rarement 5 fois, et qu'un script tombe à 20 essais par heure sur un compte. La limite par IP est plus large, car une école partage souvent une seule IP.
- **La limite du TP 1 ne suffit pas**, parce qu'elle laisse 100 essais par minute et compte par `X-Api-Key`, que l'attaquant change quand il veut. Ici, on prend l'adresse réelle de la connexion.
- **Pendant le blocage, même le bon mot de passe est refusé**, parce que sinon l'attaquant saurait qu'il l'a trouvé.
- **Un e-mail inconnu est bloqué de la même façon**, parce que sinon le 429 dirait quels comptes existent.
- **L'essai est compté avant de vérifier le mot de passe**, parce que sinon 100 requêtes envoyées en même temps passeraient toutes.
- **Les échecs sont écrits dans les journaux (e-mail, IP, nombre d'échecs), jamais le mot de passe essayé**, parce qu'il est souvent presque le bon.
- **Limites connues** : quelqu'un peut bloquer exprès le compte d'un autre pendant 15 minutes. Les compteurs sont en mémoire : ils repartent à zéro au redémarrage, et il faudrait Redis avec plusieurs serveurs. Derrière un proxy, il faudrait lire l'IP qu'il transmet.
- **Écarté** : garder seulement la limite du TP 1, parce qu'elle laisse 100 essais par minute. Compter par `X-Api-Key`, parce que l'attaquant la change quand il veut.

## Étape 7 — Des champs et des valeurs vérifiés

| Route | Champs acceptés | Valeurs permises | Décidé par le serveur |
|---|---|---|---|
| `POST /v1/users` | `displayName`, `email`, `phone`, `address`, `password` | texte non vide et limité, e-mail et téléphone valides, mot de passe de 12 à 128 caractères | `id`, `role` (`client`), hachage, date |
| `PATCH /v1/users/{id}` | `displayName`, `phone`, `address` | les mêmes | `role`, `id`, date |
| `POST /v1/login` | `email`, `password` | texte non vide | contenu du jeton |
| `POST /v1/restaurants/{id}/orders` | `items` (`dishId`, `quantity`), `promoCode` | 1 à 50 lignes, quantité de 1 à 50, plat du restaurant, code actif | prix, remise, total, `status`, client, date |
| `POST /v1/orders/{id}/payments` | aucun (en-tête `Idempotency-Key`) | 8 à 255 caractères | montant, `status`, date |
| `PATCH /v1/orders/{id}` | `status` | `delivered` seulement | livreur, date de livraison |
| `PUT /v1/drivers/{id}/position` | `lat`, `lng` | -90 à 90, -180 à 180 | livreur, date |
| `POST /v1/admin/users` | ceux de l'inscription, et `role` | `admin` ou `livreur` | `id`, hachage, date |
| `PATCH /v1/admin/users/{id}` | `role` | `admin` seulement | le reste |

- **Chaque route lit seulement les champs prévus, un par un**, jamais le corps entier, parce qu'un `{ ...body }` enregistrerait aussi `role` ou `prix`.
- **Un champ non prévu est ignoré, une valeur interdite est refusée (422)**, parce qu'ignorer un champ en trop ne casse pas les anciennes applis, alors qu'une mauvaise valeur est une erreur à corriger.
- **Un profil ne peut être modifié que par son propriétaire, même l'admin reçoit 404**, parce que l'admin « voit tout » mais ne change pas les données des autres.
- **L'e-mail et le mot de passe ne se modifient pas ici**, parce qu'ils servent à se connecter : il faudrait redemander le mot de passe actuel.
- **Écarté** : enregistrer le corps entier de la requête, parce que `role` ou `prix` passeraient. Refuser les champs en trop, parce que cela casserait les anciennes applis.

## Étape 8 — Une recherche sans injection
- **Requêtes préparées partout, sans ORM** : la structure du SQL est écrite dans le code, les valeurs reçues sont envoyées à part avec des `?`, parce qu'un texte reçu ne peut alors jamais devenir du SQL.
- **`%` et `_` neutralisés dans la recherche**, parce que dans un `LIKE` ils veulent dire « n'importe quoi » : `?q=%` renverrait toute la table, même avec une requête préparée.
- **Le SQL du projet a été relu : seuls trois morceaux sont insérés dans une requête** (`ORDER_COLUMNS`, les conditions écrites dans `access.ts`, une liste de `?`), et aucun ne vient du client. Un test échoue si un autre apparaît.
- **`q` limité à 50 caractères**, parce qu'un nom de restaurant est court et qu'une recherche énorme coûte cher.
- **Limite connue** : la recherche ignore les majuscules mais pas les accents (`creperie` ne trouve pas « Crêperie »).
- **Écarté** : coller le texte cherché dans le SQL, même nettoyé, parce qu'un oubli suffit pour une injection. Un ORM, parce que les requêtes préparées suffisent ici.

## Étape 9 — Aucun secret dans le code
- **Nos secrets** : `JWT_SECRET` (la clé qui signe les jetons) et `DEMO_PASSWORD` (le mot de passe des comptes de démo). SQLite est un simple fichier : il n'y a pas de mot de passe de base, mais `.data/` est ignoré par Git.
- **Ils vivent dans `.env`, ignoré par Git**, et `.env.example` donne les noms sans les valeurs, parce qu'on doit savoir quoi remplir sans voir le secret des autres.
- **Un nouveau membre génère sa propre clé** avec `openssl rand -hex 32`, parce que chacun a sa base locale : il n'y a rien à partager. En production, la clé serait dans un coffre ou dans les secrets de l'hébergeur.
- **L'API refuse de démarrer si la clé est absente ou fait moins de 32 caractères**, parce qu'une clé par défaut finirait en production.
- **`scripts/cherche-secrets.sh` cherche nos secrets dans tous les commits**, parce qu'un secret effacé reste lisible dans l'historique. S'il trouve quelque chose, on change le secret.
- **Limite connue** : `preuves/bloc2/case_2/login.png` montre le mot de passe des comptes de démo locaux. Il n'ouvre aucun service en ligne, mais il ne doit jamais servir ailleurs.
- **Écarté** : une clé par défaut dans le code, parce qu'elle finirait en production. Partager une même clé dans le groupe, parce que chacun a sa base locale.

## Étape 10 — Un jeton partenaire en lecture seule
- **Le jeton dit ce qu'il autorise : un droit (`scope: orders:read`) et une limite (`restaurantId`)**, parce qu'un partenaire ne doit recevoir que ce dont il a besoin. Il est signé, donc il ne peut pas changer de restaurant.
- **Il n'a pas de rôle**, parce qu'un partenaire n'est pas un compte : son jeton ne peut pas passer pour celui d'un client.
- **Le droit est vérifié dans le même tableau que les rôles (`routeRules.ts`)**, parce que le refus par défaut s'applique alors aussi aux partenaires : 403 sur toute route qui ne cite pas `orders:read`.
- **La limite est dans la requête SQL (`access.ts`)**, comme pour les clients : 403 sur la liste d'un autre restaurant, 404 sur une de ses commandes.
- **Chaque accès a sa fiche en base, relue à chaque requête**, parce qu'on peut alors retirer un seul partenaire, tout de suite, sans changer la clé qui signe tous les jetons.
- **30 jours au lieu de 15 minutes**, parce qu'un partenaire n'a pas de mot de passe pour se reconnecter. C'est acceptable car l'accès est révocable et en lecture seule.
- **Le jeton est montré une seule fois et n'est pas enregistré**, parce qu'une fuite de la base ne doit pas donner les accès des partenaires.
- **Limite connue** : le partenaire voit le `userId` des commandes. C'est un simple numéro, mais des statistiques pourraient s'en passer.
- **Écarté** : un compte ou une clé qui ouvre tout, parce que le partenaire n'a besoin que de lire un restaurant. Changer la clé de signature pour retirer un accès, parce que cela couperait tout le monde.

## Étape 11 — Les tests de sécurité
- **Au moins une attaque par règle du cours**, avec le numéro de la règle dans le nom du test, parce qu'on voit tout de suite quelle protection est cassée.
- **Un test vérifie le refus ET que rien n'a changé en base**, parce qu'une API peut répondre 403 après avoir quand même enregistré.
- **Les tests attaquent l'API de production par HTTP**, parce qu'un attaquant passe par là : tester les fonctions une par une ne verrait pas une route oubliée.
- **Base, clé de signature et mot de passe neufs à chaque lancement**, parce que les tests ne dépendent alors ni de `.env` ni des données d'un membre du groupe.
- **Écarté** : tester les fonctions une par une, parce que cela ne verrait pas une route oubliée. Utiliser la base locale, parce que le résultat dépendrait des données de chacun.

## Étape 12 (bonus) — L'écran d'autorisation
- **Le parcours** : StatMiam (`/partenaire`) envoie le client sur Miamzy (`/autoriser`), le client se connecte et répond, puis Miamzy le renvoie chez StatMiam avec un code, échangé contre un jeton. C'est le parcours « Authorization Code » d'OAuth 2, en simplifié.
- **Le client se connecte chez Miamzy, jamais chez le partenaire**, parce que le partenaire ne doit pas voir son mot de passe.
- **L'adresse contient un code, pas le jeton**, parce qu'une adresse reste dans l'historique du navigateur. Le code marche une seule fois, pendant une minute.
- **PKCE** : le partenaire garde un secret et n'envoie d'abord que son empreinte, parce qu'un code volé ne sert alors à rien sans ce secret.
- **L'adresse de retour est fixée dans le code (`server/utils/consent.ts`)**, jamais lue dans la requête, parce qu'un pirate se ferait sinon envoyer le code.
- **Même jeton qu'à l'étape 10, limité à un client au lieu d'un restaurant**, parce que les contrôles existent déjà et sont testés.
- **Le client voit ses accords et les retire (`/v1/authorizations`)** : le jeton est refusé à la requête suivante. Lui seul peut le faire, un autre client ou l'admin reçoit 404.
- **La page interdit d'être affichée dans un autre site**, parce qu'un pirate pourrait cacher le bouton « Autoriser » sous un faux bouton.
- **Limites connues** : StatMiam est servi par le même serveur que Miamzy pour la démo. Les codes sont en mémoire : un redémarrage les efface. Il n'y a pas de page pour retirer un accord, seulement la route.
- **Écarté** : mettre le jeton dans l'adresse de retour, parce qu'elle reste dans l'historique du navigateur. Lire l'adresse de retour dans la requête, parce qu'un pirate y mettrait la sienne.
